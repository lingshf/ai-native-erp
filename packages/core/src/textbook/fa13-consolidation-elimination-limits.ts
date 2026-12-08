// FA-13 (FAMA-31, D1046): the task book's contrasts 5 and 6 (the whole-set rules' refusals) and
// the widest context for the D990 length table. Every expected value is a hand-calculated
// constant (D841).
import type {
  ConsolidationContrast,
  ConsolidationRefusal,
} from "./consolidation-elimination-types.ts";
import { entry, fa13ConsolidationElimination } from "./fa13-consolidation-elimination.ts";

const base = fa13ConsolidationElimination;

/** Contrasts 5 and 6: the whole-set rules' refusals. */
export const fa13Refusals: {
  readonly bargain: ConsolidationRefusal;
  readonly twoRules: ConsolidationRefusal;
} = {
  // 5. 7,000,000 < 8,000,000: a bargain purchase, out of scope.
  bargain: {
    inputs: { ...base.inputs, cost: "7000000.00" },
    expected: { status: "invalid", issues: [{ path: [], code: "bargain_purchase" }] },
  },
  // 6. A sale below cost, and 10,000,000 − 12,000,000 − 500,000 < 0: both listed, in this order.
  twoRules: {
    inputs: { ...base.inputs, intraCost: "1100000.00", subsidiaryNetIncome: "-12000000.00" },
    expected: {
      status: "invalid",
      issues: [
        { path: [], code: "intra_sale_at_loss" },
        { path: [], code: "negative_subsidiary_equity" },
      ],
    },
  },
};

const MAX = "999999999.99";
/** The longest context for the D990 length table: six entries, entries 3 and 4 with four lines. */
export const fa13Widest: ConsolidationContrast = {
  inputs: {
    cost: MAX,
    ownershipPercent: "50.01",
    subsidiaryOpeningEquity: MAX,
    subsidiaryNetIncome: MAX,
    subsidiaryDividends: "0.01",
    parentOwnIncome: MAX,
    intraSales: MAX,
    intraCost: "0.01",
    unsoldPercent: "99.99",
  },
  expected: {
    status: "ok",
    shareOfNetAssets: "500099999.99", // 500,099,999.994999 rounds down
    goodwill: "499900000.00",
    nciAtAcquisition: "499900000.00",
    incomeShare: "500100000.00", // 1,000,199,999.989998 → .99, less 500,099,999.99
    dividendShare: "0.01", // 0.005001 rounds up
    adjustedInvestment: "1500099999.98",
    costMethodIncome: "0.01",
    subsidiaryEndingEquity: "1999999999.97",
    nciEnding: "999799999.99", // 1,999,999,999.97 − (1,000,199,999.99 − 0.01)
    nciIncome: "499899999.99",
    unrealizedProfit: "999899999.98", // 999,899,999.980002
    consolidatedNetIncome: "1000100000.00",
    attributableToParent: "500200000.01",
    entries: [
      entry(
        "equityAdjustment",
        [["investment", "500100000.00"]],
        [["investmentIncome", "500100000.00"]],
      ),
      entry("dividendAdjustment", [["investmentIncome", "0.01"]], [["investment", "0.01"]]),
      entry(
        "investmentElimination",
        [
          ["subsidiaryEquity", "1999999999.97"],
          ["goodwill", "499900000.00"],
        ],
        [
          ["investment", "1500099999.98"],
          ["nci", "999799999.99"],
        ],
      ),
      entry(
        "incomeElimination",
        [
          ["investmentIncome", "500100000.00"],
          ["nciIncome", "499899999.99"],
        ],
        [
          ["distributions", "0.01"],
          ["retainedEarnings", "999999999.98"],
        ],
      ),
      entry("intraSales", [["revenue", MAX]], [["costOfSales", MAX]]),
      entry("unrealizedProfit", [["costOfSales", "999899999.98"]], [["inventory", "999899999.98"]]),
    ],
  },
};
