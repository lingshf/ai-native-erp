// FA-13 (FAMA-31, D1046): the task book's contrasts 1–4 and 7, beside
// fa13-consolidation-elimination.ts so that file stays short; 5, 6 and the widest context are in
// fa13-consolidation-elimination-limits.ts. Every expected value is a
// hand-calculated constant (D841).
import type { ConsolidationContrast } from "./consolidation-elimination-types.ts";
import {
  entry,
  fa13ConsolidationElimination,
  fa13Entries,
} from "./fa13-consolidation-elimination.ts";

const base = fa13ConsolidationElimination;
const { equityAdjustment, dividendAdjustment, incomeElimination, intraSales, unrealizedProfit } =
  fa13Entries;
const noIntraGroup = { intraSales: "0.00", intraCost: "0.00" } as const;

/** The task book's contrasts 1–4 and 7 (shown layer); 5 and 6 are `fa13Refusals`. */
export const fa13Contrasts: {
  readonly whollyOwned: ConsolidationContrast;
  readonly loss: ConsolidationContrast;
  readonly noIntraGroup: ConsolidationContrast;
  readonly halfCent: ConsolidationContrast;
  readonly zeroEnding: ConsolidationContrast;
} = {
  // 1. 100 % for 10,500,000: no non-controlling interest anywhere.
  whollyOwned: {
    inputs: { ...base.inputs, ownershipPercent: "100.00", cost: "10500000.00" },
    expected: {
      ...base.expected,
      shareOfNetAssets: "10000000.00",
      goodwill: "500000.00",
      nciAtAcquisition: "0.00",
      incomeShare: "1500000.00",
      dividendShare: "500000.00",
      adjustedInvestment: "11500000.00", // 10,500,000 + 1,500,000 − 500,000
      costMethodIncome: "500000.00",
      nciEnding: "0.00",
      nciIncome: "0.00",
      consolidatedNetIncome: "4380000.00",
      attributableToParent: "4380000.00",
      entries: [
        entry(
          "equityAdjustment",
          [["investment", "1500000.00"]],
          [["investmentIncome", "1500000.00"]],
        ),
        entry(
          "dividendAdjustment",
          [["investmentIncome", "500000.00"]],
          [["investment", "500000.00"]],
        ),
        entry(
          "investmentElimination",
          [
            ["subsidiaryEquity", "11000000.00"],
            ["goodwill", "500000.00"],
          ],
          [["investment", "11500000.00"]],
        ),
        entry(
          "incomeElimination",
          [["investmentIncome", "1500000.00"]],
          [
            ["distributions", "500000.00"],
            ["retainedEarnings", "1000000.00"],
          ],
        ),
        intraSales,
        unrealizedProfit,
      ],
    },
  },
  // 2. A loss of 1,000,000 and no dividend: entry 1 swaps sides, entry 2 is left out.
  loss: {
    inputs: { ...base.inputs, subsidiaryNetIncome: "-1000000.00", subsidiaryDividends: "0.00" },
    expected: {
      ...base.expected,
      incomeShare: "-800000.00", // 7,200,000 − 8,000,000
      dividendShare: "0.00",
      adjustedInvestment: "8200000.00",
      costMethodIncome: "0.00",
      subsidiaryEndingEquity: "9000000.00",
      nciEnding: "1800000.00", // 9,000,000 − 7,200,000
      nciIncome: "-200000.00",
      consolidatedNetIncome: "1880000.00", // 3,000,000 − 1,000,000 − 120,000
      attributableToParent: "2080000.00", // 3,000,000 − 800,000 − 120,000
      entries: [
        entry(
          "equityAdjustment",
          [["investmentIncome", "800000.00"]],
          [["investment", "800000.00"]],
        ),
        entry(
          "investmentElimination",
          [
            ["subsidiaryEquity", "9000000.00"],
            ["goodwill", "1000000.00"],
          ],
          [
            ["investment", "8200000.00"],
            ["nci", "1800000.00"],
          ],
        ),
        entry(
          "incomeElimination",
          [["retainedEarnings", "1000000.00"]],
          [
            ["investmentIncome", "800000.00"],
            ["nciIncome", "200000.00"],
          ],
        ),
        intraSales,
        unrealizedProfit,
      ],
    },
  },
  // 3. No intra-group sale: entries 5 and 6 are left out.
  noIntraGroup: {
    inputs: { ...base.inputs, ...noIntraGroup },
    expected: {
      ...base.expected,
      unrealizedProfit: "0.00",
      consolidatedNetIncome: "4500000.00",
      attributableToParent: "4200000.00",
      entries: [
        equityAdjustment,
        dividendAdjustment,
        fa13Entries.investmentElimination,
        incomeElimination,
      ],
    },
  },
  // 4. Half cents: A0 3/40 → 0.08, A1 9/100 = 0.09, dividend 9/200 → 0.05, unrealized 1/200 → 0.01.
  halfCent: {
    inputs: {
      cost: "0.10",
      ownershipPercent: "75.00",
      subsidiaryOpeningEquity: "0.10",
      subsidiaryNetIncome: "0.02",
      subsidiaryDividends: "0.06",
      parentOwnIncome: "0.00",
      intraSales: "0.05",
      intraCost: "0.04",
      unsoldPercent: "50.00",
    },
    expected: {
      status: "ok",
      shareOfNetAssets: "0.08",
      goodwill: "0.02",
      nciAtAcquisition: "0.02",
      incomeShare: "0.01", // 0.09 − 0.08
      dividendShare: "0.05",
      adjustedInvestment: "0.06", // 0.10 + 0.01 − 0.05
      costMethodIncome: "0.05",
      subsidiaryEndingEquity: "0.06",
      nciEnding: "0.02", // 0.06 − (0.09 − 0.05)
      nciIncome: "0.01",
      unrealizedProfit: "0.01",
      consolidatedNetIncome: "0.01", // 0 + 0.02 − 0.01
      attributableToParent: "0.00", // 0 + 0.01 − 0.01
      entries: [
        entry("equityAdjustment", [["investment", "0.01"]], [["investmentIncome", "0.01"]]),
        entry("dividendAdjustment", [["investmentIncome", "0.05"]], [["investment", "0.05"]]),
        entry(
          "investmentElimination",
          [
            ["subsidiaryEquity", "0.06"],
            ["goodwill", "0.02"],
          ],
          [
            ["investment", "0.06"],
            ["nci", "0.02"],
          ],
        ),
        entry(
          "incomeElimination",
          [
            ["investmentIncome", "0.01"],
            ["nciIncome", "0.01"],
            ["retainedEarnings", "0.04"],
          ],
          [["distributions", "0.06"]],
        ),
        entry("intraSales", [["revenue", "0.05"]], [["costOfSales", "0.05"]]),
        entry("unrealizedProfit", [["costOfSales", "0.01"]], [["inventory", "0.01"]]),
      ],
    },
  },
  // 7. Ending equity exactly zero: the non-controlling interest is 0.00, never −0.01.
  zeroEnding: {
    inputs: {
      cost: "0.01",
      ownershipPercent: "60.00",
      subsidiaryOpeningEquity: "0.01",
      subsidiaryNetIncome: "0.01",
      subsidiaryDividends: "0.02",
      parentOwnIncome: "0.00",
      ...noIntraGroup,
      unsoldPercent: "0.00",
    },
    expected: {
      status: "ok",
      shareOfNetAssets: "0.01", // 0.006 → 0.01
      goodwill: "0.00",
      nciAtAcquisition: "0.00",
      incomeShare: "0.00", // 0.012 → 0.01, less 0.01
      dividendShare: "0.01", // 0.012 → 0.01
      adjustedInvestment: "0.00",
      costMethodIncome: "0.01",
      subsidiaryEndingEquity: "0.00",
      nciEnding: "0.00", // 0.00 − (0.01 − 0.01)
      nciIncome: "0.01",
      unrealizedProfit: "0.00",
      consolidatedNetIncome: "0.01",
      attributableToParent: "0.00",
      entries: [
        entry("dividendAdjustment", [["investmentIncome", "0.01"]], [["investment", "0.01"]]),
        entry(
          "incomeElimination",
          [
            ["nciIncome", "0.01"],
            ["retainedEarnings", "0.01"],
          ],
          [["distributions", "0.02"]],
        ),
      ],
    },
  },
};
