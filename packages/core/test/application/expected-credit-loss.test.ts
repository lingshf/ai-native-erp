// FAMA-36 (D1070) AC 1–2: FA-18's hand-calculated figures and contrasts 1–8, every key and its
// order; the refusal of exactly two keys; the interpret excerpt; and the invariants of every `ok`
// result over the contrasts, the widest set and at least 2,000 seeded random inputs.
import { describe, expect, it } from "vitest";
import { calculateDebtInvestment } from "@erp/core/contracts/debt-investment";
import {
  calculateExpectedCreditLoss,
  type ExpectedCreditLossFigures,
  type ExpectedCreditLossInputs,
  expectedCreditLossAnswerClaims,
  expectedCreditLossContextResult,
  expectedCreditLossSteps,
} from "@erp/core/contracts/expected-credit-loss";
import { fa18Contrasts, fa18ExpectedCreditLoss as fa18, fa18Limits } from "@erp/core/textbook";
import { expectedCreditLossInstructions } from "../../src/application/ai-interpret-scopes/expected-credit-loss.ts";

const cents = (text: string) => BigInt(text.replace(".", ""));
const decimal = (value: bigint) => {
  const digits = value.toString().padStart(3, "0");
  return `${digits.slice(0, -2)}.${digits.slice(-2)}`;
};
const ok = (inputs: ExpectedCreditLossInputs): ExpectedCreditLossFigures => {
  const result = calculateExpectedCreditLoss(inputs);
  if (result.status !== "ok") throw new Error(JSON.stringify(result));
  return result;
};
const sumOf = (rows: readonly object[], key: string) =>
  rows.reduce((sum, row) => sum + cents((row as Record<string, string>)[key] as string), 0n);

/** The balanced, positive lines, debits first, and the steps in D1070's order. */
function expectEntries(result: ExpectedCreditLossFigures) {
  const order = result.entries.map(({ step }) => expectedCreditLossSteps.indexOf(step));
  expect(order).toEqual([...order].sort((a, b) => a - b));
  expect(new Set(order).size).toBe(order.length);
  if (result.assessmentRows === 1) expect(Math.max(...order)).toBeLessThan(2);
  for (const { lines } of result.entries) {
    const side = (s: string) =>
      sumOf(
        lines.filter((l) => l.side === s),
        "amount",
      );
    expect(side("debit")).toBe(side("credit"));
    expect(lines.findIndex((l) => l.side === "credit")).toBe(
      lines.filter((l) => l.side === "debit").length,
    );
    for (const { amount } of lines) expect(cents(amount) > 0n).toBe(true);
  }
}

/** Every invariant of D1070 §calculation for one `ok` result. */
function expectInvariants(inputs: ExpectedCreditLossInputs, result: ExpectedCreditLossFigures) {
  const amortised = calculateDebtInvestment(inputs);
  if (amortised.status !== "ok") throw new Error(amortised.status);
  const m = inputs.assessments.length;
  expect(result.assessmentRows).toBe(m);
  let previousStage = 1;
  let previousLoss = 0n;
  result.rows.forEach((row, index) => {
    const finOne = amortised.schedule[index];
    const gross = cents(row.grossInterest);
    const [income, unwinding, loss] = [
      row.interestIncome,
      row.allowanceUnwinding,
      row.expectedLoss,
    ].map(cents) as [bigint, bigint, bigint];
    expect([row.period, row.grossInterest, row.closingGross]).toEqual([
      finOne?.period,
      finOne?.interestIncome,
      finOne?.closing,
    ]);
    expect(row.stage).toBe(Number(inputs.assessments[index]?.stage));
    expect(row.interestBasis).toBe(previousStage === 3 ? "amortisedCost" : "grossCarrying");
    expect(unwinding >= 0n).toBe(true);
    if (previousStage !== 3) expect(unwinding).toBe(0n);
    expect(income - cents(row.impairment)).toBe(gross - (loss - previousLoss));
    expect(cents(row.amortisedCost)).toBe(cents(row.closingGross) - loss);
    expect(cents(row.amortisedCost) >= 0n).toBe(true);
    previousStage = row.stage;
    previousLoss = loss;
  });
  const income = sumOf(result.rows, "interestIncome");
  const impairment = sumOf(result.rows, "impairment");
  expect(cents(result.totalInterestIncome)).toBe(income);
  expect(cents(result.totalImpairment)).toBe(impairment);
  expect(cents(result.totalGrossInterest)).toBe(sumOf(result.rows, "grossInterest"));
  expect(cents(result.profitOrLoss)).toBe(income - impairment);
  expect(income - impairment).toBe(cents(result.totalGrossInterest) - previousLoss);
  expect(cents(result.closingLossAllowance)).toBe(previousLoss);
  expectEntries(result);
}

describe("FA-18 three-stage impairment", () => {
  it("matches every hand-calculated figure, keys in order", () => {
    expect(JSON.stringify(calculateExpectedCreditLoss(fa18.inputs))).toBe(
      JSON.stringify(fa18.expected),
    );
  });

  it.each(Object.entries(fa18Contrasts))("matches the %s contrast in every key", (_, contrast) => {
    expect(JSON.stringify(calculateExpectedCreditLoss(contrast.inputs))).toBe(
      JSON.stringify(contrast.expected),
    );
  });

  it("contrast 6: no effective rate gives exactly status and reason", () => {
    const { inputs, expected } = fa18Limits.noRate;
    const result = calculateExpectedCreditLoss(inputs);
    expect(JSON.stringify(result)).toBe(JSON.stringify(expected));
    if (result.status === "fieldIssues") throw new Error("field issues");
    expect(JSON.stringify(expectedCreditLossContextResult(result))).toBe(JSON.stringify(expected));
  });

  it("contrast 7: one period allows no assessment", () => {
    expect(calculateExpectedCreditLoss(fa18Limits.onePeriod)).toEqual({
      status: "fieldIssues",
      issues: [{ path: ["assessments"], code: "count_mismatch" }],
    });
  });

  it("contrast 5 plus a cent: above the carrying amount, with every period's limit", () => {
    const { inputs, limit } = fa18Limits.aboveCarrying;
    expect(calculateExpectedCreditLoss(inputs)).toEqual({
      status: "fieldIssues",
      issues: [{ path: ["assessments", 0, "expectedLoss"], code: "too_large" }],
      closingGross: [limit],
    });
  });

  it("the interpret excerpt: rows 1, 2 and m in eight keys, then three totals", () => {
    const sample = expectedCreditLossContextResult(ok(fa18.inputs));
    expect(Object.keys(sample)).toEqual([
      "status",
      "assessmentRows",
      "excerpt",
      "totalInterestIncome",
      "totalImpairment",
      "closingLossAllowance",
    ]);
    if (sample.status !== "ok") throw new Error(sample.status);
    expect(sample.excerpt.map((row) => row.period)).toEqual([1, 2, 4]);
    expect(Object.keys(sample.excerpt[2] ?? {})).toEqual([
      "period",
      "stage",
      "interestBasis",
      "interestBasisAmount",
      "interestIncome",
      "allowanceUnwinding",
      "expectedLoss",
      "impairment",
    ]);
    expect(sample.excerpt[2]).toMatchObject({ stage: 3, interestBasisAmount: "935548.91" });
    const one = expectedCreditLossContextResult(ok(fa18Contrasts.oneStageThree.inputs));
    expect(one).toMatchObject({ assessmentRows: 1, excerpt: [{ period: 1 }] });
  });
});

describe("FA-18 answer claims (AUDIT-06, D1154)", () => {
  const claimsOf = (inputs: ExpectedCreditLossInputs) =>
    ok(inputs).rows.map((row) => expectedCreditLossAnswerClaims(row).impairment);

  it("calls each row's impairment a charge, a reversal or neither", () => {
    expect(claimsOf(fa18.inputs).at(-1)).toBe("charge");
    expect(claimsOf(fa18Contrasts.backToStageTwo.inputs).at(-1)).toBe("reversal");
    expect(claimsOf(fa18Contrasts.twoStageThree.inputs)).toEqual(["charge", "reversal"]);
    const exactlyZero = {
      ...fa18Contrasts.twoStageThree.inputs,
      assessments: [
        { stage: "3", expectedLoss: "300000.00" },
        { stage: "3", expectedLoss: "329985.95" },
      ],
    };
    expect(claimsOf(exactlyZero)).toEqual(["charge", "none"]);
  });

  it("tells Copilot that an impairment of 0.00 is neither a charge nor a reversal", () => {
    expect(expectedCreditLossInstructions).toContain(
      "a positive `impairment` is a charge, a negative one a reversal, and 0.00 is neither.",
    );
  });
});

describe("FA-18 invariants", () => {
  it.each([
    ["sample", fa18.inputs],
    ...Object.entries(fa18Contrasts).map(([k, c]): [string, ExpectedCreditLossInputs] => [
      k,
      c.inputs,
    ]),
    ["widest", fa18Limits.widest.inputs],
  ] as [string, ExpectedCreditLossInputs][])("%s: holds every invariant", (_, inputs) => {
    expectInvariants(inputs, ok(inputs));
  });

  it("every field at its limit: no overflow, within 50 ms", () => {
    const started = performance.now();
    const result = ok(fa18Limits.widest.inputs);
    expect(performance.now() - started).toBeLessThan(50);
    const { firstRow, laterRow, entries, ...totals } = fa18Limits.widest.expected;
    expect(result).toMatchObject(totals);
    expect(result.rows[0]).toEqual(firstRow);
    expect(result.rows.slice(1)).toEqual(result.rows.slice(1).map((_, i) => laterRow(i + 2)));
    expect(result.entries).toEqual(entries);
    const excerpt = expectedCreditLossContextResult(result);
    expect(excerpt).toMatchObject({ assessmentRows: 59, excerpt: [{}, {}, { period: 59 }] });
  });

  it("2,000 seeded random inputs: m = 1 and n − 1, stages 1→3→1, nil and full allowances", () => {
    let seed = 20_270_118;
    // Park–Miller: every product stays below 2^53.
    const next = (limit: number) => {
      seed = (seed * 48_271) % 2_147_483_647;
      return seed % limit;
    };
    let checked = 0;
    for (let i = 0; checked < 2_000; i += 1) {
      const face = 1 + next(100_000_000);
      const periods = 2 + next(i % 5 === 0 ? 59 : 8);
      const m = i % 3 === 0 ? periods - 1 : i % 3 === 1 ? 1 : 1 + next(periods - 1);
      const bond = {
        faceValue: (face / 100).toFixed(2),
        couponRatePercent: (next(2_001) / 100).toFixed(2),
        periods: String(periods),
        price: (Math.max(1, Math.floor((face * (60 + next(80))) / 100)) / 100).toFixed(2),
        transactionCosts: (next(10_000) / 100).toFixed(2),
      };
      const amortised = calculateDebtInvestment(bond);
      if (amortised.status !== "ok") continue;
      const assessments = Array.from({ length: m }, (_, j) => {
        const closing = cents(amortised.schedule[j]?.closing ?? "0");
        const pick = next(4);
        const loss =
          pick === 0 ? 0n : pick === 1 ? closing : (closing * BigInt(next(1000))) / 1000n;
        const stage = i % 4 === 0 ? [1, 3, 1][j % 3] : 1 + next(3);
        return { stage: String(stage), expectedLoss: decimal(loss) };
      });
      const inputs = { ...bond, assessments };
      expectInvariants(inputs, ok(inputs));
      checked += 1;
    }
  });
});
