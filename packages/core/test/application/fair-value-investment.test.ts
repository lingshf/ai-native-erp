// FAMA-35 (D1068) AC 1–2: FA-17's hand-calculated figures and contrasts 1–6, every key and its
// order; the interpret excerpt; and the invariants over the sample, the contrasts and at least
// 2,000 seeded random inputs (m = 0, m = 59, zero and maximum fair values, zero costs).
import { describe, expect, it } from "vitest";
import {
  calculateFairValueInvestment,
  type FairValueInvestmentFigures,
  type FairValueInvestmentInputs,
  fairValueInvestmentAnswerClaims,
  fairValueInvestmentContextResult,
  fairValueInvestmentSteps,
  type InvestmentEntry,
} from "@erp/core/contracts/fair-value-investment";
import { fa17Contrasts, fa17FairValueInvestment as fa17, fa17Limits } from "@erp/core/textbook";
import { fairValueInvestmentInstructions } from "../../src/application/ai-interpret-scopes/fair-value-investment.ts";

const cents = (text: string) => BigInt(text.replace(".", ""));
const ok = (inputs: FairValueInvestmentInputs): FairValueInvestmentFigures => {
  const result = calculateFairValueInvestment(inputs);
  if ("status" in result) throw new Error(JSON.stringify(result));
  return result;
};
const cases = { ...fa17Contrasts, ...fa17Limits };

/** The steps in D1068's order, each entry balanced, debits first, every line above zero. */
function expectEntries(entries: readonly InvestmentEntry<string>[]) {
  const order = entries.map(({ step }) => fairValueInvestmentSteps.indexOf(step));
  expect(order).toEqual([...order].sort((a, b) => a - b));
  expect(new Set(order).size).toBe(order.length);
  for (const { lines } of entries) {
    const side = (s: string) =>
      lines.filter((l) => l.side === s).reduce((sum, l) => sum + cents(l.amount), 0n);
    expect(side("debit")).toBe(side("credit"));
    const debits = lines.filter((l) => l.side === "debit").length;
    expect(lines.findIndex((l) => l.side === "credit")).toBe(debits);
    for (const { amount } of lines) expect(cents(amount) > 0n).toBe(true);
  }
}

/** Every invariant of D1068 §calculation 4 for one result. */
function expectInvariants(inputs: FairValueInvestmentInputs, result: FairValueInvestmentFigures) {
  const [p0, t, div, p] = [
    inputs.purchasePrice,
    inputs.transactionCosts,
    inputs.dividends,
    inputs.disposalPrice,
  ].map(cents) as [bigint, bigint, bigint, bigint];
  expect(cents(result.fvtpl.profitOrLoss)).toBe(p - p0 - t + div);
  expect(cents(result.fvoci.retainedEarnings)).toBe(p - p0 - t);
  expect(cents(result.fvoci.profitOrLoss)).toBe(div);
  expect(cents(result.profitOrLossDifference)).toBe(p - p0 - t);
  expect(result.fairValueRows).toBe(inputs.fairValues.length);
  result.schedule.forEach((row, index) => {
    const gap = cents(row.fvtplChange) - cents(row.fvociChange);
    expect(gap).toBe(index === 0 ? t : 0n);
  });
  expectEntries(result.fvtplEntries);
  expectEntries(result.fvociEntries);
}

describe("FA-17 equity investment at FVTPL and FVOCI", () => {
  it("matches every hand-calculated figure, keys in order", () => {
    expect(JSON.stringify(calculateFairValueInvestment(fa17.inputs))).toBe(
      JSON.stringify(fa17.expected),
    );
  });

  it.each(Object.entries(cases))("matches the %s contrast in every key", (_, contrast) => {
    expect(JSON.stringify(calculateFairValueInvestment(contrast.inputs))).toBe(
      JSON.stringify(contrast.expected),
    );
  });

  it("each column has exactly its seven keys and the result has no status", () => {
    const result = ok(fa17.inputs);
    expect(Object.keys(result.fvtpl)).toEqual(Object.keys(fa17.expected.fvtpl));
    expect(Object.keys(result.fvtpl)).toHaveLength(7);
    expect(Object.keys(result.fvoci)).toHaveLength(7);
    expect(result).not.toHaveProperty("status");
  });

  it("the interpret excerpt: the sample's JSON, rows 1, 2 and m, and none when m = 0", () => {
    expect(JSON.stringify(fairValueInvestmentContextResult(ok(fa17.inputs)))).toBe(
      JSON.stringify({
        fairValueRows: 2,
        excerpt: fa17.expected.schedule,
        fvtpl: fa17.expected.fvtpl,
        fvoci: fa17.expected.fvoci,
        profitOrLossDifference: "58000.00",
      }),
    );
    const none = fairValueInvestmentContextResult(ok(fa17Contrasts.soldAtOnce.inputs));
    expect(none).toMatchObject({ fairValueRows: 0, excerpt: [] });
    const widest = fairValueInvestmentContextResult(ok(fa17Limits.widest.inputs));
    const rows = fa17Limits.widest.expected.schedule;
    expect(widest).toMatchObject({ fairValueRows: 59, excerpt: [rows[0], rows[1], rows[58]] });
  });
});

describe("FA-17 answer claims (AUDIT-06, D1154)", () => {
  it("says dividends were received only when `dividendIncome` is not 0.00", () => {
    const claimOf = (inputs: FairValueInvestmentInputs) =>
      fairValueInvestmentAnswerClaims(ok(inputs)).dividends;
    expect(claimOf(fa17.inputs)).toBe("received");
    expect(claimOf(fa17Contrasts.noCostsNoDividends.inputs)).toBe("none");
    expect(claimOf(fa17Contrasts.soldAtOnce.inputs)).toBe("none");
  });

  it("tells Copilot to say there are none when `dividendIncome` is 0.00", () => {
    expect(fairValueInvestmentInstructions).toContain(
      "Any dividends (`dividendIncome`) are investment income in both columns; when it is 0.00 say there are none and that FVOCI's `profitOrLoss` has nothing in it.",
    );
    expect(fairValueInvestmentInstructions).not.toContain("Dividends are investment income");
  });

  // AUDIT-11 (D1160, FA17-1): no transaction costs, so neither column has one.
  it("says transaction costs were incurred only when `transactionCostExpense` is not 0.00", () => {
    const claimOf = (inputs: FairValueInvestmentInputs) =>
      fairValueInvestmentAnswerClaims(ok(inputs)).transactionCostsIncurred;
    expect(claimOf(fa17.inputs)).toBe(true);
    expect(claimOf(fa17Contrasts.noCostsNoDividends.inputs)).toBe(false);
    expect(claimOf({ ...fa17Contrasts.soldAtOnce.inputs, transactionCosts: "0.00" })).toBe(false);
    expect(claimOf({ ...fa17.inputs, transactionCosts: "0.01" })).toBe(true);
  });

  it("tells Copilot to say there are none when `transactionCostExpense` is 0.00", () => {
    expect(fairValueInvestmentInstructions).toContain(
      "transaction costs (`transactionCostExpense`) reduce investment income (when it is 0.00 say there are none and both columns start at the same amount), each fair-value change",
    );
  });
});

describe("FA-17 invariants", () => {
  it.each([
    ["sample", fa17.inputs],
    ...Object.entries(cases).map(([k, c]): [string, FairValueInvestmentInputs] => [k, c.inputs]),
  ] as [string, FairValueInvestmentInputs][])("%s: holds every invariant", (_, inputs) => {
    expectInvariants(inputs, ok(inputs));
  });

  it("2,000 seeded random inputs, with m = 0, m = 59, zero and maximum amounts", () => {
    let seed = 20_261_208;
    // Park–Miller: every product stays below 2^53.
    const next = (limit: number) => {
      seed = (seed * 48_271) % 2_147_483_647;
      return seed % limit;
    };
    const amount = (i: number) =>
      i % 7 === 0 ? "0.00" : i % 11 === 0 ? "999999999.99" : (next(200_000_000) / 100).toFixed(2);
    for (let i = 0; i < 2_000; i += 1) {
      const m = i % 5 === 0 ? 0 : i % 5 === 1 ? 59 : next(8);
      const inputs: FairValueInvestmentInputs = {
        purchasePrice: i % 13 === 0 ? "999999999.99" : ((1 + next(100_000_000)) / 100).toFixed(2),
        transactionCosts: i % 3 === 0 ? "0.00" : amount(i + 1),
        fairValues: Array.from({ length: m }, (_, j) => amount(i + j)),
        dividends: amount(i + 2),
        disposalPrice: amount(i + 3),
      };
      expectInvariants(inputs, ok(inputs));
    }
  });
});
