// FAMA-31 (D1046) AC 1–2: FA-13's hand-calculated figures, contrasts 1–7 and the widest context,
// every key and its order; the exact layer of the half-cent case as fractions; and the
// three-field acquisition. The invariants are in consolidation-elimination-invariants.test.ts.
import { describe, expect, it } from "vitest";
import {
  calculateConsolidationElimination,
  consolidationEliminationAcquisition,
  consolidationEliminationExact,
} from "@erp/core/contracts/consolidation-elimination";
import {
  fa13ConsolidationElimination as fa13,
  fa13Contrasts,
  fa13Refusals,
  fa13Widest,
} from "@erp/core/textbook";

const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? (a < 0n ? -a : a) : gcd(b, a % b));
/** Millionths of a currency unit as a reduced fraction of a unit. */
const fraction = (millionths: bigint) => {
  const divisor = gcd(millionths, 1_000_000n);
  return { n: millionths / divisor, d: 1_000_000n / divisor };
};
const json = (value: unknown) => JSON.stringify(value);

describe("FA-13 consolidation eliminations", () => {
  it("matches every hand-calculated figure and entry line, keys in order", () => {
    const result = calculateConsolidationElimination(fa13.inputs);
    expect(result).toEqual(fa13.expected);
    expect(json(result)).toBe(json(fa13.expected));
  });

  it.each(Object.entries(fa13Contrasts))("matches the %s contrast in every key", (_, contrast) => {
    expect(json(calculateConsolidationElimination(contrast.inputs))).toBe(json(contrast.expected));
  });

  it("matches the widest context: six entries, entries 3 and 4 with four lines each", () => {
    const result = calculateConsolidationElimination(fa13Widest.inputs);
    expect(json(result)).toBe(json(fa13Widest.expected));
    if (result.status !== "ok") return;
    expect(result.entries.map(({ lines }) => lines.length)).toEqual([2, 2, 4, 4, 2, 2]);
  });

  it("refuses contrast 5 with exactly the bargain purchase", () => {
    expect(calculateConsolidationElimination(fa13Refusals.bargain.inputs)).toStrictEqual({
      status: "invalid",
      issues: [{ path: [], code: "bargain_purchase" }],
    });
  });

  it("refuses contrast 6 with both broken rules, in order, and nothing else", () => {
    const result = calculateConsolidationElimination(fa13Refusals.twoRules.inputs);
    expect(result).toStrictEqual({
      status: "invalid",
      issues: [
        { path: [], code: "intra_sale_at_loss" },
        { path: [], code: "negative_subsidiary_equity" },
      ],
    });
    expect(Object.keys(result)).toEqual(["status", "issues"]);
  });

  it("lists all three whole-set rules when every one is broken", () => {
    const { inputs } = fa13Refusals.twoRules;
    expect(calculateConsolidationElimination({ ...inputs, cost: "7000000.00" })).toEqual({
      status: "invalid",
      issues: ["bargain_purchase", "intra_sale_at_loss", "negative_subsidiary_equity"].map(
        (code) => ({ path: [], code }),
      ),
    });
  });

  it("shows the acquisition from its three fields alone, equal to the full result's", () => {
    const { cost, ownershipPercent, subsidiaryOpeningEquity } = fa13.inputs;
    expect(
      consolidationEliminationAcquisition({ cost, ownershipPercent, subsidiaryOpeningEquity }),
    ).toEqual({
      shareOfNetAssets: "8000000.00",
      goodwill: "1000000.00",
      nciAtAcquisition: "2000000.00",
    });
    for (const partial of [
      { cost: "0", ownershipPercent, subsidiaryOpeningEquity },
      { cost: "7000000.00", ownershipPercent, subsidiaryOpeningEquity },
    ])
      expect(consolidationEliminationAcquisition(partial)).toBeUndefined();
  });
});

describe("FA-13 precision", () => {
  it("case 4, exact layer: A0 3/40, A1 9/100, dividend 9/200, unrealized 1/200", () => {
    const { exact } = consolidationEliminationExact(fa13Contrasts.halfCent.inputs);
    expect(fraction(exact.shareAtAcquisition)).toEqual({ n: 3n, d: 40n });
    expect(fraction(exact.shareAfterIncome)).toEqual({ n: 9n, d: 100n });
    expect(fraction(exact.dividendShare)).toEqual({ n: 9n, d: 200n });
    expect(fraction(exact.unrealizedProfit)).toEqual({ n: 1n, d: 200n });
  });

  it("case 4, public layer: shares round on the accumulated balance, half away from zero", () => {
    expect(calculateConsolidationElimination(fa13Contrasts.halfCent.inputs)).toMatchObject({
      shareOfNetAssets: "0.08", // A0
      incomeShare: "0.01", // A1 0.09 − A0 0.08, not round(0.015) = 0.02
      dividendShare: "0.05",
      nciEnding: "0.02",
      unrealizedProfit: "0.01",
      attributableToParent: "0.00",
    });
  });

  it("case 7: the ending non-controlling interest is 0.00 when the equity is zero", () => {
    const exact = consolidationEliminationExact(fa13Contrasts.zeroEnding.inputs);
    expect(exact.subsidiaryEndingEquity).toBe(0n);
    expect(exact.nciEnding).toBe(0n);
  });
});
