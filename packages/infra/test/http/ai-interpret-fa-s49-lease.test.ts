import { interpretInstruction } from "@erp/core/application";
import {
  fa14Contrasts,
  fa14LeaseLiability as fa14,
  type LeaseLiabilityContrast,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { copilotPort, recordingPort, type AiCall } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// S49 `leaseLiability` (FAMA-32, D1047): only the five inputs are sent; the server recomputes the
// liability, the schedule excerpt and the journal. A field's N+1, a missing timing, a sent result
// or any extra or missing key is a 400. There is no whole-set rule.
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
const body = (inputs: object = fa14.inputs, overrides: object = {}, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "leaseLiability", inputs, ...scope },
  teaching: true,
  language: "zh",
  ...overrides,
});
const withField = (change: object) => body({ ...fa14.inputs, ...change });

/** The hand-calculated result as the context sends it: rows 1, 2 and the last, keys in order. */
function contextResult({ expected }: LeaseLiabilityContrast) {
  const { schedule, entries, ...head } = expected;
  const scheduleExcerpt =
    schedule.length <= 3 ? schedule : [schedule[0], schedule[1], schedule.at(-1)];
  return { ...head, scheduleExcerpt, entries };
}

/** §2.1 `leaseLiability` row: the inputs and FA-14's hand-calculated result, nothing else. */
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: interpretInstruction(true, "leaseLiability"),
  context: {
    scope: "leaseLiability",
    teaching: true,
    language: "zh",
    inputs: fa14.inputs,
    result: contextResult(fa14),
  },
});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: leaseLiability sends the inputs and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(
        target,
        body(undefined, { question: "利息为何逐期减少？" }),
      );
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer") {
        expect(result.text).toMatch(/^演示解读/u);
        for (const quoted of ["432947.67", "442947.67", "67052.33", "会计原理"])
          expect(result.text).toContain(quoted);
      }
    });
    expect(adapter.calls).toEqual([expected("利息为何逐期减少？")]);
    // Copilot only: the payload on the wire, independent of the recorded call.
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected("利息为何逐期减少？"));
    const sent = adapter.calls[0]?.context;
    expect(Object.keys(sent ?? {}).sort()).toEqual(
      ["inputs", "language", "result", "scope", "teaching"].sort(),
    );
    const shown = sent && "result" in sent ? sent.result : null;
    expect(JSON.stringify(shown)).toBe(JSON.stringify(contextResult(fa14)));
    expect(shown).toMatchObject({ scheduleRows: 5 });
  }, 60_000);

it.each([
  ["case 3: one row", "onePeriodInArrears", 1],
  ["case 4: no rows", "onePeriodInAdvance", 0],
] as const)("leaseLiability %s in the excerpt", async (_name, contrast, length) => {
  const { target, adapter } = await start();
  await askInterpret(target, body(fa14Contrasts[contrast].inputs));
  const sent = adapter.calls[0]?.context;
  const shown = sent && "result" in sent ? sent.result : null;
  expect(shown).toStrictEqual(contextResult(fa14Contrasts[contrast]));
  expect(shown).toMatchObject({ scheduleRows: length });
  expect((shown as { scheduleExcerpt: unknown[] }).scheduleExcerpt).toHaveLength(length);
});

it("leaseLiability rejects a sent result and extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { timing: _timing, ...noTiming } = fa14.inputs;
  const { payment: _payment, ...noPayment } = fa14.inputs;
  const bodies = [
    body(fa14.inputs, {}, { result: contextResult(fa14) }),
    withField({ result: contextResult(fa14) }),
    withField({ note: "x" }),
    body(noTiming),
    body(noPayment),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});

it.each(["", "middle"])("leaseLiability rejects the timing %j", async (timing) => {
  const { target, adapter } = await start();
  expect((await target.send("interpret", withField({ timing }))).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});

const MAX = "999999999.99";
const PAST = "1000000000.00";
it.each([
  ["payment lower bound", { payment: "0.01" }, { payment: "0.00" }],
  ["payment upper bound", { payment: MAX }, { payment: PAST }],
  ["periods lower bound", { periods: "1" }, { periods: "0" }],
  ["periods upper bound", { periods: "60" }, { periods: "61" }],
  ["periods whole", { periods: "12" }, { periods: "1.5" }],
  ["rate ≥ 0", { ratePercent: "0.00" }, { ratePercent: "-0.01" }],
  ["rate upper bound", { ratePercent: "20.00" }, { ratePercent: "20.01" }],
  ["direct costs ≥ 0", { initialDirectCosts: "0" }, { initialDirectCosts: "-0.01" }],
  ["direct costs upper bound", { initialDirectCosts: MAX }, { initialDirectCosts: PAST }],
  ["amount places", { payment: "100.25" }, { payment: "100.255" }],
])("leaseLiability %s: N is accepted, N+1 is a 400 (D900)", async (_name, at, past) => {
  const { target, adapter } = await start();
  expect((await target.send("interpret", withField(at))).status).toBe(200);
  const calls = adapter.calls.length;
  expect((await target.send("interpret", withField(past))).status).toBe(400);
  expect(adapter.calls).toHaveLength(calls);
});
