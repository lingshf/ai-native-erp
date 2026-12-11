// FAMA-32 (D1047) AC 1–2: FA-14's hand-calculated figures and contrasts 1–6, every key and its
// order (contrast 6 row by row); the exact layer as fractions; the invariants of every result,
// with and without unpaid payments, over the contrasts, the field bounds and seeded random inputs;
// and every field at its limit.
import { describe, expect, it } from "vitest";
import {
  calculateLeaseLiability,
  type LeaseLiabilityFigures,
  type LeaseLiabilityInputs,
  leaseLiabilityAnswerClaims,
  leaseLiabilityContextResult,
  leaseLiabilityExact,
  leaseUnpaidPeriods,
} from "@erp/core/contracts/lease-liability";
import { fa14Contrasts, fa14LeaseLiability as fa14, fa14Widest } from "@erp/core/textbook";
import { leaseLiabilityInstructions } from "../../src/application/ai-interpret-scopes/lease-liability.ts";

/** Two periods of 0.01 at 1.00 %, in arrears: both rows' interest rounds to 0.00. */
const fa14FlatInterest: LeaseLiabilityInputs = {
  payment: "0.01",
  periods: "2",
  ratePercent: "1.00",
  timing: "end",
  initialDirectCosts: "0.00",
};

/** Two-place decimal text as whole cents. */
const cents = (text: string) => BigInt(text.replace(".", ""));
const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? a : gcd(b, a % b));
/** Cents over a denominator as a reduced fraction of a currency unit. */
const units = ({ numerator, denominator }: { numerator: bigint; denominator: bigint }) => {
  const d = denominator * 100n;
  const divisor = gcd(numerator, d);
  return { n: numerator / divisor, d: d / divisor };
};
const ok = (inputs: LeaseLiabilityInputs): LeaseLiabilityFigures => {
  const result = calculateLeaseLiability(inputs);
  if (result.status !== "ok") throw new Error(JSON.stringify(result.issues));
  return result;
};
/** round(x × rate%) for cents x and the rate in hundredths of a percent, half away from zero. */
const roundedInterest = (opening: bigint, rate: bigint) =>
  (opening * rate * 2n + 10_000n) / 20_000n;

/** Every invariant of D1047 AC2 for one result. */
function expectInvariants(inputs: LeaseLiabilityInputs, result: LeaseLiabilityFigures) {
  const paid = cents(result.paidAtCommencement);
  const liability = cents(result.leaseLiability);
  expect(cents(result.rightOfUseAsset)).toBe(liability + paid + cents(inputs.initialDirectCosts));
  for (const { lines } of result.entries) {
    const side = (s: string) =>
      lines.filter((l) => l.side === s).reduce((sum, l) => sum + cents(l.amount), 0n);
    expect(side("debit")).toBe(side("credit"));
    for (const { amount } of lines) expect(cents(amount) > 0n).toBe(true);
  }
  const m = result.scheduleRows;
  expect(result.schedule).toHaveLength(m);
  if (m === 0) {
    expect(liability).toBe(0n);
    expect(result.totalInterest).toBe("0.00");
    expect(leaseLiabilityContextResult(result).scheduleExcerpt).toEqual([]);
    expect(result.entries.map(({ step }) => step)).toEqual(["initialRecognition"]);
    expect(result.entries[0]?.lines.some((l) => l.account === "leaseLiability")).toBe(false);
    return;
  }
  const { presentValues } = leaseLiabilityExact(inputs);
  const rate = cents(inputs.ratePercent);
  const payment = cents(inputs.payment);
  let opening = liability;
  let interestSum = 0n;
  result.schedule.forEach((row, index) => {
    const [o, i, p, c] = [row.opening, row.interest, row.payment, row.closing].map(cents);
    const pv = presentValues[m - index - 1];
    if (!pv) throw new Error("missing present value");
    expect(c).toBe((pv.numerator * 2n + pv.denominator) / (pv.denominator * 2n));
    expect([o, p]).toEqual([opening, payment]);
    expect(c).toBe(o + i - p);
    expect(0n <= c && c <= o).toBe(true);
    expect(i >= 0n).toBe(true);
    const gap = i - roundedInterest(o, rate);
    expect(gap >= -1n && gap <= 1n).toBe(true);
    if (rate === 0n) expect(i).toBe(0n);
    interestSum += i;
    opening = c;
  });
  expect(opening).toBe(0n);
  expect(cents(result.totalInterest)).toBe(interestSum);
  expect(interestSum).toBe(payment * BigInt(m) - liability);
}

describe("FA-14 lease liability", () => {
  it("matches every hand-calculated figure, keys in order", () => {
    expect(JSON.stringify(calculateLeaseLiability(fa14.inputs))).toBe(
      JSON.stringify(fa14.expected),
    );
  });

  it.each(Object.entries(fa14Contrasts))("matches the %s contrast in every key", (_, contrast) => {
    expect(JSON.stringify(calculateLeaseLiability(contrast.inputs))).toBe(
      JSON.stringify(contrast.expected),
    );
  });

  it("the interpret excerpt: rows 1, 2 and the last; every row once when three or fewer", () => {
    const excerpt = leaseLiabilityContextResult(ok(fa14.inputs));
    expect(Object.keys(excerpt)).toEqual([
      "status",
      "paidAtCommencement",
      "leaseLiability",
      "rightOfUseAsset",
      "totalInterest",
      "scheduleRows",
      "scheduleExcerpt",
      "entries",
    ]);
    const rows = fa14.expected.schedule;
    expect(excerpt.scheduleExcerpt).toEqual([rows[0], rows[1], rows[4]]);
    const one = leaseLiabilityContextResult(ok(fa14Contrasts.onePeriodInArrears.inputs));
    expect(one.scheduleExcerpt).toEqual(fa14Contrasts.onePeriodInArrears.expected.schedule);
    const three = leaseLiabilityContextResult(ok({ ...fa14.inputs, periods: "3" }));
    expect(three.scheduleExcerpt.map(({ period }) => period)).toEqual([1, 2, 3]);
  });

  it("counts the unpaid payments once periods and timing are valid", () => {
    expect(leaseUnpaidPeriods({ periods: "5", timing: "end" })).toBe(5);
    expect(leaseUnpaidPeriods({ periods: "5", timing: "start" })).toBe(4);
    expect(leaseUnpaidPeriods({ periods: "5", timing: "" })).toBeUndefined();
    expect(leaseUnpaidPeriods({ periods: "0", timing: "end" })).toBeUndefined();
  });
});

describe("FA-14 answer claims (AUDIT-06, D1154)", () => {
  const trendOf = (inputs: LeaseLiabilityInputs) =>
    leaseLiabilityAnswerClaims(leaseLiabilityContextResult(ok(inputs))).interestTrend;

  it("says interest falls only when the last row's interest is below the first's", () => {
    expect(trendOf(fa14.inputs)).toBe("falls");
    expect(trendOf(fa14Contrasts.onePeriodInArrears.inputs)).toBe("singleRow");
    // Both rows' interest is 0.00 (AUDIT-04 inventory FA14-3).
    expect(trendOf(fa14FlatInterest)).toBe("notFalling");
  });

  it("tells Copilot the excerpt has a single row when `scheduleRows` is 1", () => {
    expect(leaseLiabilityInstructions).toContain(
      "Otherwise walk through `scheduleExcerpt`: it holds row 1, row 2 and the last row of `scheduleRows`, without repeats, so it has a single row when `scheduleRows` is 1.",
    );
    expect(leaseLiabilityInstructions).not.toContain("rows 1, 2 and the last");
  });
});

describe("FA-14 precision and invariants", () => {
  it("exact layer: the sample's present value and contrast 5's 1/40", () => {
    const sample = leaseLiabilityExact(fa14.inputs);
    // 100,000 × (1 − 1.05^−5) / 0.05 = 1,768,202,000,000 / 4,084,101
    expect(units(sample.presentValues[5] ?? { numerator: 0n, denominator: 1n })).toEqual({
      n: 1_768_202_000_000n,
      d: 4_084_101n,
    });
    const half = leaseLiabilityExact(fa14Contrasts.halfCent.inputs);
    expect(units(half.presentValues[1] ?? { numerator: 0n, denominator: 1n })).toEqual({
      n: 1n,
      d: 40n,
    });
  });

  it("public layer: contrast 5's half cent rounds away from zero; interest is not round(0.006)", () => {
    expect(ok(fa14Contrasts.halfCent.inputs)).toMatchObject({
      leaseLiability: "0.03",
      schedule: [{ interest: "0.00" }],
    });
  });

  it.each([
    ["sample", fa14.inputs],
    ...Object.entries(fa14Contrasts).map(([k, c]): [string, LeaseLiabilityInputs] => [k, c.inputs]),
    ["widest", fa14Widest.inputs],
    ["one period at the limits, in advance", { ...fa14Widest.inputs, periods: "1" }],
    ["one period at the limits, in arrears", { ...fa14Widest.inputs, periods: "1", timing: "end" }],
    ["smallest payment, zero rate", { ...fa14.inputs, payment: "0.01", ratePercent: "0.00" }],
  ] as [string, LeaseLiabilityInputs][])("%s: holds every invariant", (_, inputs) => {
    expectInvariants(inputs, ok(inputs));
  });

  it("every field at its limit: no overflow, no plug", () => {
    const result = ok(fa14Widest.inputs);
    const { lastRow, ...figures } = fa14Widest.expected;
    expect(result).toMatchObject(figures);
    expect(result.schedule.at(-1)).toEqual(lastRow);
    expect(result.entries.map(({ step, lines }) => [step, lines.length])).toEqual([
      ["initialRecognition", 3],
      ["firstInterest", 2],
      ["firstPayment", 2],
    ]);
  });

  it("seeded random inputs, small and large payments, keep every invariant", () => {
    let seed = 20_261_208;
    // Park–Miller: every product stays below 2^53.
    const next = (limit: number) => {
      seed = (seed * 48_271) % 2_147_483_647;
      return seed % limit;
    };
    for (let i = 0; i < 200; i += 1) {
      const small = i % 2 === 0;
      const payment = small ? 1 + next(500) : 1 + next(1_999_999_999) * 50;
      const inputs: LeaseLiabilityInputs = {
        payment: (payment / 100).toFixed(2),
        periods: String(2 + next(59)),
        ratePercent: (next(2_001) / 100).toFixed(2),
        timing: next(2) ? "end" : "start",
        initialDirectCosts: (next(1_000_000) / 100).toFixed(2),
      };
      const result = ok(inputs);
      expect(result.scheduleRows >= 1).toBe(true);
      expectInvariants(inputs, result);
    }
  });
});
