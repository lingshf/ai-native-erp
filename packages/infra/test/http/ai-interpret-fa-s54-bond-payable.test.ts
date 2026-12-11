import { interpretInstruction } from "@erp/core/application";
import {
  type BondPayableExpectation,
  type BondPayableRowExpectation,
  fa19BondPayable as fa19,
  fa19Contrasts,
  fa19Limits,
  fa19Refusals,
} from "@erp/core/textbook";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { type AiCall, copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// S54 `bondPayable` (FAMA-37, D1077) AC 4 and 6: only the seven raw inputs are sent; the server
// recomputes the split, rows 1, 2 and c of the schedule and the conversion entry. A field issue
// (the cross-field one too), a sent result or an extra or missing key is a 400 that reaches no
// model, and nothing is written.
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
const body = (inputs: object = fa19.inputs, overrides: object = {}, scope: object = {}) => ({
  company: "AI",
  month: "2026-02",
  scope: { kind: "bondPayable", inputs, ...scope },
  teaching: true,
  language: "zh",
  ...overrides,
});
const withField = (change: object) => body({ ...fa19.inputs, ...change });

/** The hand-calculated result as the context sends it: rows 1, 2 and c and the conversion entry. */
function contextResult(expected: BondPayableExpectation) {
  const { schedule, entries, ...head } = expected;
  const excerpt: BondPayableRowExpectation[] =
    schedule.length <= 3
      ? [...schedule]
      : [schedule[0], schedule[1], schedule.at(-1)].flatMap((row) => (row ? [row] : []));
  return {
    status: head.status,
    liabilityComponent: head.liabilityComponent,
    equityComponent: head.equityComponent,
    interestAdjustment: head.interestAdjustment,
    couponCash: head.couponCash,
    marketRatePercent: head.marketRatePercent,
    conversionPeriod: head.conversionPeriod,
    scheduleRows: head.scheduleRows,
    scheduleExcerpt: excerpt,
    totalInterestExpense: head.totalInterestExpense,
    carryingAtConversion: head.carryingAtConversion,
    interestAdjustmentAtConversion: head.interestAdjustmentAtConversion,
    shareCapital: head.shareCapital,
    capitalReserve: head.capitalReserve,
    conversionEntry: entries.find(({ step }) => step === "conversion")?.lines,
  };
}

/**
 * The claims the sample allows (D1145): a debit adjustment, amortised by each period's difference
 * (AUDIT-06, D1154 FA19-3), credited out at conversion.
 */
const sampleClaims =
  "Claims allowed for this result: The initial `interestAdjustment` is a debit. Each period's difference between the interest expense and the coupon amortises it. At conversion the remaining `interestAdjustmentAtConversion` is credited out.";

const expected = (prompt: string): AiCall => ({
  mode: "interpret",
  prompt,
  instruction: `${interpretInstruction(true, "bondPayable")} ${sampleClaims}`,
  context: {
    scope: "bondPayable",
    teaching: true,
    language: "zh",
    inputs: fa19.inputs,
    result: contextResult(fa19.expected),
  },
});
const shownResult = (call: AiCall | undefined) => {
  const sent = call?.context;
  return sent && "result" in sent ? sent.result : null;
};
const keys = (value: unknown) => Object.keys(value ?? {});

for (const mode of ["demo", "copilot"] as const)
  it(`${mode}: bondPayable sends the raw inputs and the server's result, without writing`, async () => {
    const { target, adapter } = await start(mode);
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(
        target,
        body(undefined, { question: "资本公积怎么来的？" }),
      );
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        for (const quoted of ["12988.43", "8169.74", "94818.69", "会计原理"])
          expect(result.text).toContain(quoted);
    });
    expect(adapter.calls).toEqual([expected("资本公积怎么来的？")]);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(expected("资本公积怎么来的？"));
    const context = adapter.calls[0]?.context;
    expect(keys(context)).toEqual(["scope", "teaching", "language", "inputs", "result"]);
    expect(context && "inputs" in context ? context.inputs : null).toStrictEqual(fa19.inputs);
    expect(keys(context && "inputs" in context ? context.inputs : null)).toEqual([
      "faceValue",
      "couponRatePercent",
      "periods",
      "marketRatePercent",
      "proceeds",
      "conversionPeriod",
      "shareCapital",
    ]);
    const result = shownResult(adapter.calls[0]) as ReturnType<typeof contextResult>;
    expect(JSON.stringify(result)).toBe(JSON.stringify(contextResult(fa19.expected)));
    expect(keys(result)).toHaveLength(15);
    for (const row of result.scheduleExcerpt)
      expect(keys(row)).toEqual([
        "period",
        "opening",
        "interestExpense",
        "coupon",
        "amortisation",
        "closing",
      ]);
    for (const line of result.conversionEntry ?? [])
      expect(keys(line)).toEqual(["side", "account", "amount"]);
    expect(result.conversionEntry?.[0]).toEqual({
      side: "debit",
      account: "bondFace",
      amount: fa19.inputs.faceValue,
    });
  }, 60_000);

it("bondPayable case 7 sends one row; every limit sends rows 1, 2 and 60 of 60", async () => {
  const { target, adapter } = await start();
  await askInterpret(target, body(fa19Contrasts.onePeriod.inputs));
  expect(JSON.stringify(shownResult(adapter.calls[0]))).toBe(
    JSON.stringify(contextResult(fa19Contrasts.onePeriod.expected)),
  );
  expect(shownResult(adapter.calls[0])).toMatchObject({ scheduleRows: 1, scheduleExcerpt: [{}] });
  await askInterpret(target, body(fa19Limits.widest.inputs));
  const [first, last] = fa19Limits.widest.rows;
  expect(shownResult(adapter.calls[1])).toMatchObject({
    ...fa19Limits.widest.head,
    scheduleRows: 60,
    scheduleExcerpt: [first, { period: 2 }, last],
  });
});

it("bondPayable cases 5, 6 and 10 send exactly the five refusal keys", async () => {
  const { target, adapter } = await start();
  const refusals = [
    fa19Refusals.noEquity,
    fa19Refusals.shareCapitalExceeds,
    fa19Refusals.splitFails,
  ];
  for (const [index, { inputs, expected: refused }] of refusals.entries()) {
    expect((await target.send("interpret", body(inputs))).status).toBe(200);
    expect(shownResult(adapter.calls[index])).toStrictEqual(refused);
    expect(keys(shownResult(adapter.calls[index]))).toHaveLength(5);
  }
});

it("bondPayable rejects a sent result, a cross-field issue, extra or missing keys", async () => {
  const { target, adapter } = await start();
  const { proceeds: _proceeds, ...noProceeds } = fa19.inputs;
  const bodies = [
    body(fa19.inputs, {}, { result: contextResult(fa19.expected) }),
    withField({ result: contextResult(fa19.expected) }),
    withField({ note: "x" }),
    withField({ conversionPeriod: "6" }),
    withField({ faceValue: "1".repeat(41) }),
    body(noProceeds),
  ];
  for (const sent of bodies) expect((await target.send("interpret", sent)).status).toBe(400);
  expect(adapter.calls).toEqual([]);
});

const MAX = "999999999.99";
const OVER = "1000000000.00";
const wide = {
  faceValue: MAX,
  couponRatePercent: "0.00",
  periods: "60",
  marketRatePercent: "20.00",
  proceeds: MAX,
  conversionPeriod: "60",
  shareCapital: MAX,
};
it.each([
  ["face 0.01 and 0.00", { faceValue: "100000.00" }, { faceValue: "0.00" }],
  ["face at the limit", wide, { ...wide, faceValue: OVER }],
  ["face places", { faceValue: "100000.01" }, { faceValue: "100000.001" }],
  ["coupon 0.00 and −0.01", { couponRatePercent: "0.00" }, { couponRatePercent: "-0.01" }],
  [
    "coupon 20.00 and 20.01",
    { couponRatePercent: "20.00", proceeds: "200000.00" },
    { couponRatePercent: "20.01", proceeds: "200000.00" },
  ],
  [
    "periods 1 and 0",
    { periods: "1", conversionPeriod: "1" },
    { periods: "0", conversionPeriod: "1" },
  ],
  ["periods 60 and 61", { periods: "60" }, { periods: "61" }],
  [
    "market 0.01 and 0.00",
    { marketRatePercent: "0.01", proceeds: "120000.00" },
    { marketRatePercent: "0.00" },
  ],
  ["market 20.00 and 20.01", { marketRatePercent: "20.00" }, { marketRatePercent: "20.01" }],
  ["proceeds at the limit", wide, { ...wide, proceeds: OVER }],
  ["conversion 1 and 0", { conversionPeriod: "1" }, { conversionPeriod: "0" }],
  ["conversion at periods and one after", { conversionPeriod: "5" }, { conversionPeriod: "6" }],
  ["share 0.01 and 0.00", { shareCapital: "0.01" }, { shareCapital: "0.00" }],
  ["share at the limit", wide, { ...wide, shareCapital: OVER }],
  ["share places", { shareCapital: "10000.01" }, { shareCapital: "10000.011" }],
])("bondPayable %s: N is accepted, N+1 is a 400 (D900)", async (_name, at, past) => {
  const { target, adapter } = await start();
  expect((await target.send("interpret", withField(at))).status).toBe(200);
  const calls = adapter.calls.length;
  expect((await target.send("interpret", withField(past))).status).toBe(400);
  expect(adapter.calls).toHaveLength(calls);
});
