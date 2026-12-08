import { interpretInstruction } from "@erp/core/application";
import {
  type DebtInvestmentExpectation,
  fa15Contrasts,
  fa15DebtInvestment as fa15,
  fa15Refusals,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// S50 `debtInvestment` (FAMA-33, D1055): only the five inputs are sent; the server recomputes the
// amortised cost, the schedule excerpt and the journal. A field's N+1, a sent result or any extra or
// missing key is a 400; a whole set without an effective rate is still a 200 and is interpreted.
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
const body = (inputs: object = fa15.inputs, overrides: object = {}, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "debtInvestment", inputs, ...scope },
  teaching: true,
  language: "zh",
  ...overrides,
});
const withField = (change: object) => body({ ...fa15.inputs, ...change });

/** The hand-calculated result as the context sends it: rows 1, 2 and the last, keys in order. */
function contextResult(expected: DebtInvestmentExpectation) {
  const { schedule, entries, ...head } = expected;
  const scheduleExcerpt =
    schedule.length <= 3 ? schedule : [schedule[0], schedule[1], schedule.at(-1)];
  return { ...head, scheduleExcerpt, entries };
}

/** §2.1 `debtInvestment` row: the inputs and FA-15's hand-calculated result, nothing else. */
const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: interpretInstruction(true, "debtInvestment"),
  context: {
    scope: "debtInvestment",
    teaching: true,
    language: "zh",
    inputs: fa15.inputs,
    result: contextResult(fa15.expected),
  },
});
const shownResult = (call: AiCall | undefined) => {
  const sent = call?.context;
  return sent && "result" in sent ? sent.result : null;
};

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: debtInvestment sends the inputs and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(
        target,
        body(undefined, { question: "为何实际利率更高？" }),
      );
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer") {
        expect(result.text).toMatch(/^演示解读/u);
        for (const quoted of ["1000000.00", "9.9953", "545000.00", "会计原理"])
          expect(result.text).toContain(quoted);
      }
    });
    expect(adapter.calls).toEqual([expected("为何实际利率更高？")]);
    // Copilot only: the payload on the wire, independent of the recorded call.
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected("为何实际利率更高？"));
    expect(Object.keys(adapter.calls[0]?.context ?? {}).sort()).toEqual(
      ["inputs", "language", "result", "scope", "teaching"].sort(),
    );
    const shown = shownResult(adapter.calls[0]);
    expect(JSON.stringify(shown)).toBe(JSON.stringify(contextResult(fa15.expected)));
    expect(shown).toMatchObject({ scheduleRows: 5 });
    expect((shown as { scheduleExcerpt: unknown[] }).scheduleExcerpt).toHaveLength(3);
  }, 60_000);

it("debtInvestment case 5: a one-period excerpt has one row", async () => {
  const { target, adapter } = await start();
  await askInterpret(target, body(fa15Contrasts.onePeriod.inputs));
  const shown = shownResult(adapter.calls[0]);
  expect(JSON.stringify(shown)).toBe(
    JSON.stringify(contextResult(fa15Contrasts.onePeriod.expected)),
  );
  expect((shown as { scheduleExcerpt: unknown[] }).scheduleExcerpt).toHaveLength(1);
});

it.each([
  ["case 6", "belowZero"],
  ["case 7", "aboveLimit"],
] as const)("debtInvestment %s is a 200 whose result is the four-key refusal", async (_, name) => {
  const { target, adapter } = await start();
  const result = await askInterpret(target, body(fa15Refusals[name].inputs));
  expect(result).toMatchObject({ status: "answer" });
  const shown = shownResult(adapter.calls[0]);
  expect(JSON.stringify(shown)).toBe(JSON.stringify(fa15Refusals[name].expected));
  expect(Object.keys(shown ?? {})).toHaveLength(4);
});

it("debtInvestment rejects a sent result and extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { price: _price, ...noPrice } = fa15.inputs;
  const { periods: _periods, ...noPeriods } = fa15.inputs;
  const bodies = [
    body(fa15.inputs, {}, { result: contextResult(fa15.expected) }),
    withField({ result: contextResult(fa15.expected) }),
    withField({ note: "x" }),
    body(noPrice),
    body(noPeriods),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});

const MAX = "999999999.99";
const PAST = "1000000000.00";
it.each([
  ["face value lower bound", { faceValue: "0.01" }, { faceValue: "0.00" }],
  ["face value upper bound", { faceValue: MAX }, { faceValue: PAST }],
  ["price lower bound", { price: "0.01" }, { price: "0.00" }],
  ["price upper bound", { price: MAX }, { price: PAST }],
  ["coupon rate ≥ 0", { couponRatePercent: "0.00" }, { couponRatePercent: "-0.01" }],
  ["coupon rate upper bound", { couponRatePercent: "20.00" }, { couponRatePercent: "20.01" }],
  ["periods lower bound", { periods: "1" }, { periods: "0" }],
  ["periods upper bound", { periods: "60" }, { periods: "61" }],
  ["periods whole", { periods: "12" }, { periods: "1.5" }],
  ["costs ≥ 0", { transactionCosts: "0" }, { transactionCosts: "-0.01" }],
  ["costs upper bound", { transactionCosts: MAX }, { transactionCosts: PAST }],
  ["amount places", { price: "995000.25" }, { price: "995000.255" }],
])("debtInvestment %s: N is accepted, N+1 is a 400 (D900)", async (_name, at, past) => {
  const { target, adapter } = await start();
  expect((await target.send("interpret", withField(at))).status).toBe(200);
  const calls = adapter.calls.length;
  expect((await target.send("interpret", withField(past))).status).toBe(400);
  expect(adapter.calls).toHaveLength(calls);
});
