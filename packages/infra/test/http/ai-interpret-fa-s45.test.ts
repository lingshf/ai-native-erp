import { interpretInstruction } from "@erp/core/application";
import { fa10Contrasts, fa10ProfitAppropriation as fa10 } from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { copilotPort, recordingPort, type AiCall } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// S45 `profitAppropriation` (FAMA-25, D994): only the eight inputs are sent; the server recomputes
// the reserves and entries. A field's N+1, a sent result or any extra key is a 400; dividends above
// the profit available to investors are the result's 200 `invalid`.
let fixture: Awaited<ReturnType<typeof aiHttpFixture>> | undefined;
let tracking: { stop(): void } | undefined;
afterEach(async () => {
  await fixture?.close();
  tracking?.stop();
  fixture = tracking = undefined;
});

const modes = {
  demo() {
    return { ...recordingPort(new DemoAiAdapter()), provider: "demo" as const };
  },
  copilot() {
    const copilot = copilotPort("Synthetic interpretation.");
    const recorded = recordingPort(copilot.port);
    return { ...recorded, provider: "copilot" as const, sent: copilot.payload };
  },
};
async function start(mode: keyof typeof modes = "demo") {
  tracking = trackSqliteConnections();
  const adapter = modes[mode]();
  fixture = await aiHttpFixture(adapter.port, adapter.provider);
  return { target: fixture, adapter };
}
const body = (inputs: object = fa10.inputs, overrides: object = {}, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "profitAppropriation", inputs, ...scope },
  teaching: true,
  language: "zh",
  ...overrides,
});
/** The loss-forward contrast pays no dividend, so no accepted bound trips the dividend rule. */
const withField = (change: object, base: object = fa10Contrasts.lossForward.inputs) =>
  body({ ...base, ...change });

/**
 * The claims the sample allows: a loss brought forward is made good (D1145), and both reserves
 * are drawn, so their order is named (AUDIT-05, D1152).
 */
const sampleClaims =
  "Claims allowed for this result: First say that `lossRecovered` makes good a loss brought forward and the rest of the net profit is the `appropriationBase`. The `statutoryReserve` is drawn first, then the `discretionaryReserve`: quote both in that order.";

/** §2.1 `profitAppropriation` row: the inputs and FA-10's hand-calculated result, nothing else. */
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "profitAppropriation")} ${sampleClaims}`,
  context: {
    scope: "profitAppropriation",
    teaching: true,
    language: "zh",
    inputs: fa10.inputs,
    result: fa10.expected,
  },
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: profitAppropriation sends the inputs and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, body(undefined, { question: "为何先弥补亏损？" }));
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer") {
        expect(result.text).toMatch(/^演示解读/u);
        for (const quoted of ["130000.00", "13000.00", "6500.00", "50500.00", "会计原理"])
          expect(result.text).toContain(quoted);
      }
    });
    expect(adapter.calls).toEqual([expected("为何先弥补亏损？")]);
    // Copilot only: the payload on the wire, independent of the recorded call.
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected("为何先弥补亏损？"));
    const sent = adapter.calls[0]?.context;
    expect(JSON.stringify(sent && "result" in sent ? sent.result : null)).toBe(
      JSON.stringify(fa10.expected),
    );
  }, 60_000);

it("profitAppropriation answers the capped contrast in English without the principles", async () => {
  const { target, adapter } = await start();
  const english = await askInterpret(
    target,
    body(fa10Contrasts.capped.inputs, { teaching: false, language: "en" }),
  );
  const text = english.status === "answer" ? english.text : "";
  expect(text).toMatch(/^Demo interpretation/u);
  expect(text).toContain("reached its cap: only 5000.00");
  expect(text).not.toContain("principles");
  expect(adapter.calls.at(-1)?.context).toMatchObject({ result: fa10Contrasts.capped.expected });
});

it("profitAppropriation refuses dividends above the available profit with a 200 invalid", async () => {
  const { target, adapter } = await start();
  const refused = {
    status: "invalid",
    issues: [{ path: ["dividends"], code: "dividends_exceed_distributable" }],
  };
  const over = await target.send("interpret", body(fa10Contrasts.lossForwardDividends.inputs));
  expect(over.status).toBe(200);
  expect(await over.json()).toEqual(refused);
  const pastExact = await target.send(
    "interpret",
    withField({ dividends: "110500.01" }, fa10.inputs),
  );
  expect(pastExact.status).toBe(200);
  expect(await pastExact.json()).toEqual(refused);
  expect(adapter.calls).toEqual([]);
  const exact = withField({ dividends: "110500.00" }, fa10.inputs);
  expect(await askInterpret(target, exact)).toMatchObject({ status: "answer" });
  expect(adapter.calls).toHaveLength(1);
  expect(adapter.calls[0]?.context).toMatchObject({
    result: { status: "value", endingRetained: "0.00" },
  });
});

it("profitAppropriation rejects a sent result and extra, missing or long fields with a 400", async () => {
  const { target, adapter } = await start();
  const { netProfit: _left, ...missing } = fa10.inputs;
  const bodies = [
    body(fa10.inputs, {}, { result: fa10.expected }),
    withField({ result: fa10.expected }),
    withField({ note: "x" }),
    body(missing),
    withField({ netProfit: "1".repeat(41) }),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});

it.each([
  [
    "amount upper bound",
    { openingRetained: "1000000000000.00" },
    { openingRetained: "1000000000000.01" },
  ],
  ["amount lower bound", { netProfit: "-1000000000000.00" }, { netProfit: "-1000000000000.01" }],
  ["amount places", { netProfit: "150000.25" }, { netProfit: "150000.255" }],
  ["rate upper bound", { statutoryRate: "100" }, { statutoryRate: "100.01" }],
  ["rate lower bound", { statutoryCapRatio: "0" }, { statutoryCapRatio: "-0.01" }],
  ["rate places", { discretionaryRate: "12.25" }, { discretionaryRate: "12.255" }],
  ["registered capital", { registeredCapital: "0.01" }, { registeredCapital: "0" }],
  ["dividends ≥ 0", { dividends: "0" }, { dividends: "-0.01" }],
])("profitAppropriation %s: N answers, N+1 is a 400 (D900)", async (_name, at, past) => {
  const { target, adapter } = await start();
  expect(await askInterpret(target, withField(at))).toMatchObject({ status: "answer" });
  expect((await target.send("interpret", withField(past))).status).toBe(400);
  expect(adapter.calls).toHaveLength(1);
});
