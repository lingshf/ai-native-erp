// FAMA-33 (D1055) AC 1–2: FA-15's hand-calculated figures, contrasts 1–8 and the bounds, every key
// and its order; the exact layer (k and PV(k) ≥ C > PV(k + 1)) apart from the public strings; the
// invariants of every `ok` result over the contrasts, the limits and seeded random inputs.
import { describe, expect, it } from "vitest";
import {
  calculateDebtInvestment,
  type DebtInvestmentFigures,
  type DebtInvestmentInputs,
  debtInvestmentAnswerClaims,
  debtInvestmentContextResult,
  debtInvestmentExact,
  presentValue,
  RATE_SCALE,
} from "@erp/core/contracts/debt-investment";
import {
  fa15Contrasts,
  fa15DebtInvestment as fa15,
  fa15Refusals,
  fa15Widest,
} from "@erp/core/textbook";
import { debtInvestmentInstructions } from "../../src/application/ai-interpret-scopes/debt-investment.ts";

const cents = (text: string) => BigInt(text.replace(".", ""));
const ok = (inputs: DebtInvestmentInputs): DebtInvestmentFigures => {
  const result = calculateDebtInvestment(inputs);
  if (result.status !== "ok") throw new Error(JSON.stringify(result));
  return result;
};
/** round(x × k / 10^18) for cents x, half away from zero; x and k are never negative here. */
const roundedIncome = (opening: bigint, k: bigint) =>
  (opening * k * 2n + RATE_SCALE) / (RATE_SCALE * 2n);
/** C and the cash flows of a valid input set, in cents. */
function flowsOf(inputs: DebtInvestmentInputs) {
  const face = cents(inputs.faceValue);
  const rate = cents(inputs.couponRatePercent);
  return {
    amount: cents(inputs.price) + cents(inputs.transactionCosts),
    flows: {
      face,
      coupon: (face * rate * 2n + 10_000n) / 20_000n,
      periods: Number(inputs.periods),
    },
  };
}
/** PV(k / 10^18) ≥ C, as an exact comparison of fractions. */
function coveredAt(inputs: DebtInvestmentInputs, k: bigint) {
  const { amount, flows } = flowsOf(inputs);
  const { numerator, denominator } = presentValue(flows, k);
  return numerator >= amount * denominator;
}

/** Every invariant of D1055 AC2 for one result. */
function expectInvariants(inputs: DebtInvestmentInputs, result: DebtInvestmentFigures) {
  const { amount, flows } = flowsOf(inputs);
  expect(cents(result.initialAmount)).toBe(amount);
  expect(cents(result.interestAdjustment)).toBe(amount - flows.face);
  for (const { lines } of result.entries) {
    const side = (s: string) =>
      lines.filter((l) => l.side === s).reduce((sum, l) => sum + cents(l.amount), 0n);
    expect(side("debit")).toBe(side("credit"));
    for (const { amount: a } of lines) expect(cents(a) > 0n).toBe(true);
  }
  const exact = debtInvestmentExact(inputs);
  if (exact.status !== "ok") throw new Error(exact.reason);
  const k = exact.rateNumerator;
  const n = flows.periods;
  expect(result.schedule).toHaveLength(n);
  expect(result.scheduleRows).toBe(n);
  let opening = amount;
  let incomeSum = 0n;
  result.schedule.forEach((row, index) => {
    const [o, i, c, a, closing] = [
      row.opening,
      row.interestIncome,
      row.coupon,
      row.amortisation,
      row.closing,
    ].map(cents);
    const pv = exact.remainingValues[n - index - 1];
    if (!pv) throw new Error("missing remaining value");
    expect(closing).toBe((pv.numerator * 2n + pv.denominator) / (pv.denominator * 2n));
    expect([row.period, o, c]).toEqual([index + 1, opening, flows.coupon]);
    expect(closing).toBe(o + i - c);
    expect(a).toBe(i - c);
    expect(i >= 0n).toBe(true);
    const gap = i - roundedIncome(o, k);
    expect(gap >= -1n && gap <= 1n).toBe(true);
    if (k === 0n) expect(i).toBe(0n);
    incomeSum += i;
    opening = closing;
  });
  expect(opening).toBe(flows.face);
  expect(cents(result.totalInterestIncome)).toBe(incomeSum);
  expect(incomeSum).toBe(flows.coupon * BigInt(n) + flows.face - amount);
}

const exactCases: [string, DebtInvestmentInputs, bigint | undefined][] = [
  ["sample", fa15.inputs, fa15.rateNumerator],
  ...Object.entries(fa15Contrasts).map(
    ([key, c]): [string, DebtInvestmentInputs, bigint | undefined] => [
      key,
      c.inputs,
      c.rateNumerator,
    ],
  ),
  ["widest", fa15Widest.inputs, fa15Widest.rateNumerator],
];

describe("FA-15 debt investment", () => {
  it("matches every hand-calculated figure, keys in order", () => {
    expect(JSON.stringify(calculateDebtInvestment(fa15.inputs))).toBe(
      JSON.stringify(fa15.expected),
    );
  });

  it.each(Object.entries(fa15Contrasts))("matches the %s contrast in every key", (_, contrast) => {
    expect(JSON.stringify(calculateDebtInvestment(contrast.inputs))).toBe(
      JSON.stringify(contrast.expected),
    );
  });

  it.each(Object.entries(fa15Refusals))("%s: exactly four keys, no schedule or entries", (_, c) => {
    const result = calculateDebtInvestment(c.inputs);
    expect(JSON.stringify(result)).toBe(JSON.stringify(c.expected));
    if (result.status === "fieldIssues") throw new Error("field issues");
    expect(JSON.stringify(debtInvestmentContextResult(result))).toBe(JSON.stringify(c.expected));
  });

  it("adjacent inputs at both bounds fall on either side of `ok`", () => {
    expect(calculateDebtInvestment(fa15Contrasts.zeroRate.inputs).status).toBe("ok");
    expect(calculateDebtInvestment(fa15Refusals.belowZero.inputs).status).toBe("invalid");
    expect(calculateDebtInvestment(fa15Contrasts.rateAtLimit.inputs).status).toBe("ok");
    expect(calculateDebtInvestment(fa15Refusals.justAboveLimit.inputs).status).toBe("invalid");
  });

  it("the interpret excerpt: rows 1, 2 and the last; every row once when three or fewer", () => {
    const excerpt = debtInvestmentContextResult(ok(fa15.inputs));
    expect(Object.keys(excerpt)).toEqual([
      "status",
      "initialAmount",
      "interestAdjustment",
      "couponCash",
      "effectiveRatePercent",
      "totalInterestIncome",
      "scheduleRows",
      "scheduleExcerpt",
      "entries",
    ]);
    const rows = fa15.expected.schedule;
    expect(excerpt).toMatchObject({ scheduleExcerpt: [rows[0], rows[1], rows[4]] });
    const one = debtInvestmentContextResult(ok(fa15Contrasts.onePeriod.inputs));
    expect(one).toMatchObject({ scheduleExcerpt: fa15Contrasts.onePeriod.expected.schedule });
    const three = debtInvestmentContextResult(ok({ ...fa15.inputs, periods: "3" }));
    expect(three).toMatchObject({ scheduleExcerpt: [{ period: 1 }, { period: 2 }, { period: 3 }] });
  });
});

describe("FA-15 answer claims (AUDIT-06, D1154)", () => {
  const couponOf = (inputs: DebtInvestmentInputs) =>
    debtInvestmentAnswerClaims(inputs, ok(inputs)).coupon;

  it("calls a bond zero-coupon only when its rate is exactly 0, not when its coupon rounds to 0.00", () => {
    expect(couponOf(fa15.inputs)).toBe("paid");
    expect(couponOf(fa15Contrasts.zeroCoupon.inputs)).toBe("zeroRate");
    expect(couponOf(fa15Contrasts.smallLong.inputs)).toBe("roundsToZero");
  });

  it("tells Copilot the excerpt has a single row when `scheduleRows` is 1", () => {
    const one = debtInvestmentContextResult(ok({ ...fa15.inputs, periods: "1" }));
    expect(one.status === "ok" && one.scheduleExcerpt).toHaveLength(1);
    expect(debtInvestmentInstructions).toContain(
      "Walk through `scheduleExcerpt`: it holds row 1, row 2 and the last row of `scheduleRows`, without repeats, so it has a single row when `scheduleRows` is 1.",
    );
    expect(debtInvestmentInstructions).not.toContain("rows 1, 2 and the last");
  });
});

describe("FA-15 precision and invariants", () => {
  it.each(exactCases)("%s: exact k with PV(k) ≥ C > PV(k + 1)", (_, inputs, expected) => {
    const exact = debtInvestmentExact(inputs);
    if (exact.status !== "ok") throw new Error(exact.reason);
    if (expected !== undefined) expect(exact.rateNumerator).toBe(expected);
    const k = exact.rateNumerator;
    expect(coveredAt(inputs, k)).toBe(true);
    if (k < RATE_SCALE) expect(coveredAt(inputs, k + 1n)).toBe(false);
  });

  it("upper bound: k = 10^18 and PV(1) is exactly C", () => {
    const { inputs } = fa15Contrasts.rateAtLimit;
    const { amount, flows } = flowsOf(inputs);
    const { numerator, denominator } = presentValue(flows, RATE_SCALE);
    expect(numerator).toBe(amount * denominator);
  });

  it.each([
    ["sample", fa15.inputs],
    ...Object.entries(fa15Contrasts).map(([k, c]): [string, DebtInvestmentInputs] => [k, c.inputs]),
    ["widest", fa15Widest.inputs],
    [
      "one period, largest amounts",
      { ...fa15Widest.inputs, periods: "1", transactionCosts: "100000000.00" },
    ],
  ] as [string, DebtInvestmentInputs][])("%s: holds every invariant", (_, inputs) => {
    expectInvariants(inputs, ok(inputs));
  });

  it("every field at its limit: no overflow, no plug", () => {
    const result = ok(fa15Widest.inputs);
    const { firstRow, secondClosing, lastRow, ...figures } = fa15Widest.expected;
    expect(result).toMatchObject(figures);
    expect(result.schedule[0]).toEqual(firstRow);
    expect(result.schedule[1]?.closing).toBe(secondClosing);
    expect(result.schedule.at(-1)).toEqual(lastRow);
    expect(result.entries.map(({ step, lines }) => [step, lines.length])).toEqual([
      ["initialRecognition", 3],
      ["firstInterest", 3],
      ["firstCoupon", 2],
    ]);
  });

  it("seeded random inputs, small, large and cheap, keep every invariant", () => {
    let seed = 20_261_215;
    // Park–Miller: every product stays below 2^53.
    const next = (limit: number) => {
      seed = (seed * 48_271) % 2_147_483_647;
      return seed % limit;
    };
    let checked = 0;
    for (let i = 0; checked < 120; i += 1) {
      const small = i % 2 === 0;
      const face = small ? 1 + next(100_000) : 1 + next(1_999_999_999) * 50;
      // Every third set is bought cheap, so the rate leans high.
      const share = i % 3 === 0 ? 5 + next(40) : 60 + next(60);
      const inputs: DebtInvestmentInputs = {
        faceValue: (face / 100).toFixed(2),
        couponRatePercent: (next(2_001) / 100).toFixed(2),
        periods: String(1 + next(60)),
        price: (Math.max(1, Math.floor((face * share) / 100)) / 100).toFixed(2),
        transactionCosts: (next(small ? 100 : 1_000_000) / 100).toFixed(2),
      };
      const result = calculateDebtInvestment(inputs);
      if (result.status !== "ok") continue;
      expectInvariants(inputs, result);
      checked += 1;
    }
  });
});
