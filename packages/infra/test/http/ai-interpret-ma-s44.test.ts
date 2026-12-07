import { interpretInstruction } from "@erp/core/application";
import { ma11Contrasts, ma11KeepOrDrop as ma11 } from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { copilotPort, recordingPort, type AiCall } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// S44 `keepOrDrop` (FAMA-23, D980): only the six inputs are sent; the server recomputes the
// product's profit and the change on dropping, and a field's N+1, a sent result or any extra key
// is a 400.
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
const body = (inputs: object = ma11.inputs, overrides: object = {}, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "keepOrDrop", inputs, ...scope },
  teaching: true,
  language: "zh",
  ...overrides,
});
const withField = (change: object) => body({ ...ma11.inputs, ...change });

/** §2.1 `keepOrDrop` row: the inputs and MA-11's hand-calculated result, nothing else. */
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: interpretInstruction(true, "keepOrDrop"),
  context: {
    scope: "keepOrDrop",
    teaching: true,
    language: "zh",
    inputs: ma11.inputs,
    result: ma11.expected,
  },
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: keepOrDrop sends the inputs and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, body(undefined, { question: "亏损为何不停产？" }));
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer") {
        expect(result.text).toMatch(/^演示解读/u);
        for (const quoted of ["-24437.50", "50562.50", "-50562.50", "75000.00", "会计原理"])
          expect(result.text).toContain(quoted);
      }
    });
    expect(adapter.calls).toEqual([expected("亏损为何不停产？")]);
    // Copilot only: the payload on the wire, independent of the recorded call.
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected("亏损为何不停产？"));
    const sent = adapter.calls[0]?.context;
    expect(JSON.stringify(sent && "result" in sent ? sent.result : null)).toBe(
      JSON.stringify(ma11.expected),
    );
  }, 60_000);

it("keepOrDrop answers the rent-out contrast in English without the principles", async () => {
  const { target, adapter } = await start();
  const english = await askInterpret(
    target,
    body(ma11Contrasts.rentOut.inputs, { teaching: false, language: "en" }),
  );
  const text = english.status === "answer" ? english.text : "";
  expect(text).toMatch(/^Demo interpretation/u);
  expect(text).toContain("9437.50");
  expect(text).toContain("so drop the line");
  expect(text).not.toContain("principles");
  expect(adapter.calls.at(-1)?.context).toMatchObject({ result: ma11Contrasts.rentOut.expected });
});

it("keepOrDrop rejects a sent result and extra, missing or long fields with a 400", async () => {
  const { target, adapter } = await start();
  const { revenue: _left, ...missing } = ma11.inputs;
  const bodies = [
    body(ma11.inputs, {}, { result: ma11.expected }),
    withField({ result: ma11.expected }),
    withField({ note: "x" }),
    body(missing),
    withField({ revenue: "1".repeat(41) }),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});

it.each([
  ["amount", { revenue: "1000000000000.00" }, { revenue: "1000000000000.01" }],
  ["amount places", { variableCost: "273437.25" }, { variableCost: "273437.255" }],
  ["amount ≥ 0", { alternativeIncome: "0" }, { alternativeIncome: "-0.01" }],
  [
    "other products' upper bound",
    { otherProductsProfit: "1000000000000.00" },
    { otherProductsProfit: "1000000000000.01" },
  ],
  [
    "other products' lower bound",
    { otherProductsProfit: "-1000000000000.00" },
    { otherProductsProfit: "-1000000000000.01" },
  ],
])("keepOrDrop %s: N answers, N+1 is a 400 (D900)", async (_name, at, past) => {
  const { target, adapter } = await start();
  expect(await askInterpret(target, withField(at))).toMatchObject({ status: "answer" });
  expect((await target.send("interpret", withField(past))).status).toBe(400);
  expect(adapter.calls).toHaveLength(1);
});
