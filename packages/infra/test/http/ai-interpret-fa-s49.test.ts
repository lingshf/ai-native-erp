import { interpretInstruction } from "@erp/core/application";
import { fa12EquityMethod as fa12, fa12OutOfRange } from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { copilotPort, recordingPort, type AiCall } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// S49 `equityMethod` (FAMA-30, D1042): only the six inputs are sent; the server recomputes the
// roll-forward and the journal. A field's N+1, a sent result or any extra or missing key is a 400;
// a carrying amount below zero before income (case 5) is the result's 200 `invalid` (D912).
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
const body = (inputs: object = fa12.inputs, overrides: object = {}, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "equityMethod", inputs, ...scope },
  teaching: true,
  language: "zh",
  ...overrides,
});
const withField = (change: object) => body({ ...fa12.inputs, ...change });

/** The claims the sample allows (D1145): no loss left unrecognised. */
const sampleClaims =
  "Claims allowed for this result: No loss is left unrecognised; do not mention a memorandum amount.";

/** §2.1 `equityMethod` row: the inputs and FA-12's hand-calculated result, nothing else. */
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "equityMethod")} ${sampleClaims}`,
  context: {
    scope: "equityMethod",
    teaching: true,
    language: "zh",
    inputs: fa12.inputs,
    result: fa12.expected,
  },
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: equityMethod sends the inputs and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(
        target,
        body(undefined, { question: "为何分红冲减账面价值？" }),
      );
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer") {
        expect(result.text).toMatch(/^演示解读/u);
        for (const quoted of ["3600000.00", "600000.00", "4110000.00", "1200000.00", "会计原理"])
          expect(result.text).toContain(quoted);
      }
    });
    expect(adapter.calls).toEqual([expected("为何分红冲减账面价值？")]);
    // Copilot only: the payload on the wire, independent of the recorded call.
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected("为何分红冲减账面价值？"));
    const sent = adapter.calls[0]?.context;
    expect(Object.keys(sent ?? {}).sort()).toEqual(
      ["inputs", "language", "result", "scope", "teaching"].sort(),
    );
    expect(JSON.stringify(sent && "result" in sent ? sent.result : null)).toBe(
      JSON.stringify(fa12.expected),
    );
  }, 60_000);

it("equityMethod refuses case 5 with a 200 invalid, without the AI", async () => {
  const { target, adapter } = await start();
  const response = await target.send("interpret", body(fa12OutOfRange.inputs));
  expect(response.status).toBe(200);
  expect(await response.json()).toStrictEqual({
    status: "invalid",
    issues: [{ path: [], code: "negative_before_income" }],
  });
  expect(adapter.calls).toEqual([]);
});

it("equityMethod rejects a sent result and extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { investeeOci: _left, ...missing } = fa12.inputs;
  const bodies = [
    body(fa12.inputs, {}, { result: fa12.expected }),
    withField({ result: fa12.expected }),
    withField({ note: "x" }),
    body(missing),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});

const MAX = "999999999.99";
const PAST = "1000000000.00";
it.each([
  ["cost lower bound", { cost: "0.01" }, { cost: "0.00" }],
  ["cost upper bound", { cost: MAX }, { cost: PAST }],
  ["fair net assets ≥ 0", { investeeFairNetAssets: "0" }, { investeeFairNetAssets: "-0.01" }],
  ["fair net assets upper bound", { investeeFairNetAssets: MAX }, { investeeFairNetAssets: PAST }],
  ["ownership lower bound", { ownershipPercent: "20.00" }, { ownershipPercent: "19.99" }],
  ["ownership upper bound", { ownershipPercent: "50.00" }, { ownershipPercent: "50.01" }],
  ["net income lower bound", { investeeNetIncome: `-${MAX}` }, { investeeNetIncome: `-${PAST}` }],
  ["net income upper bound", { investeeNetIncome: MAX }, { investeeNetIncome: PAST }],
  ["OCI lower bound", { investeeOci: `-${MAX}` }, { investeeOci: `-${PAST}` }],
  ["OCI upper bound", { investeeOci: MAX }, { investeeOci: PAST }],
  ["dividends ≥ 0", { investeeDividends: "0" }, { investeeDividends: "-0.01" }],
  ["dividends upper bound", { investeeDividends: MAX }, { investeeDividends: PAST }],
  ["amount places", { cost: "100.25" }, { cost: "100.255" }],
])("equityMethod %s: N is accepted, N+1 is a 400 (D900)", async (_name, at, past) => {
  const { target, adapter } = await start();
  // N passes the schema; it may still meet the whole-set rule (dividends at their limit).
  expect((await target.send("interpret", withField(at))).status).toBe(200);
  const calls = adapter.calls.length;
  expect((await target.send("interpret", withField(past))).status).toBe(400);
  expect(adapter.calls).toHaveLength(calls);
});
