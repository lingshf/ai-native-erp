// FA-13 (FAMA-31, D1046): the consolidation worksheet of a parent that bought 80 % of a subsidiary
// at the start of the year, carries it at cost in its own books and sold it goods, part of them
// still unsold at year end. Own data in the style of textbook examples; every expected value is a
// hand-calculated constant, never computed by the system under test (D841).
import type {
  ConsolidationEntryExpectation,
  ConsolidationLineExpectation,
  ConsolidationSampleAccount,
  ConsolidationScenario,
} from "./consolidation-elimination-types.ts";

type Step = ConsolidationEntryExpectation["step"];
type Pair = readonly [ConsolidationSampleAccount, string];
const lines = (side: "debit" | "credit", pairs: readonly Pair[]): ConsolidationLineExpectation[] =>
  pairs.map(([account, amount]) => ({ side, account, amount }));
/** One worksheet entry: its debit lines, then its credit lines. */
export const entry = (
  step: Step,
  debits: readonly Pair[],
  credits: readonly Pair[],
): ConsolidationEntryExpectation => ({
  step,
  lines: [...lines("debit", debits), ...lines("credit", credits)],
});

/** The sample's six entries, named so the contrasts can reuse the ones they share. */
export const fa13Entries = {
  // 9,200,000 − 8,000,000: (10,000,000 + 1,500,000) × 80 % less 10,000,000 × 80 %
  equityAdjustment: entry(
    "equityAdjustment",
    [["investment", "1200000.00"]],
    [["investmentIncome", "1200000.00"]],
  ),
  // 500,000 × 80 %, booked as income under the cost method
  dividendAdjustment: entry(
    "dividendAdjustment",
    [["investmentIncome", "400000.00"]],
    [["investment", "400000.00"]],
  ),
  investmentElimination: entry(
    "investmentElimination",
    [
      ["subsidiaryEquity", "11000000.00"],
      ["goodwill", "1000000.00"],
    ],
    [
      ["investment", "9800000.00"],
      ["nci", "2200000.00"],
    ],
  ),
  incomeElimination: entry(
    "incomeElimination",
    [
      ["investmentIncome", "1200000.00"],
      ["nciIncome", "300000.00"],
    ],
    [
      ["distributions", "500000.00"],
      ["retainedEarnings", "1000000.00"],
    ],
  ),
  intraSales: entry("intraSales", [["revenue", "1000000.00"]], [["costOfSales", "1000000.00"]]),
  // (1,000,000 − 700,000) × 40 %
  unrealizedProfit: entry(
    "unrealizedProfit",
    [["costOfSales", "120000.00"]],
    [["inventory", "120000.00"]],
  ),
} as const;

export const fa13ConsolidationElimination: ConsolidationScenario = {
  id: "FA-13",
  title: "合并抵销（工作底稿） / Consolidation eliminations (worksheet)",
  source: "自编，仿教材例题风格",
  references: [
    { book: "openstax-fa", chapters: ["Investments: consolidation"] },
    { book: "cpa-kuaiji", chapters: ["财务报告（合并财务报表）"] },
  ],
  inputs: {
    cost: "9000000.00",
    ownershipPercent: "80.00",
    subsidiaryOpeningEquity: "10000000.00",
    subsidiaryNetIncome: "1500000.00",
    subsidiaryDividends: "500000.00",
    parentOwnIncome: "3000000.00",
    intraSales: "1000000.00",
    intraCost: "700000.00",
    unsoldPercent: "40.00",
  },
  expected: {
    status: "ok",
    shareOfNetAssets: "8000000.00", // 10,000,000 × 80 %
    goodwill: "1000000.00", // 9,000,000 − 8,000,000
    nciAtAcquisition: "2000000.00", // 10,000,000 − 8,000,000
    incomeShare: "1200000.00", // 9,200,000 − 8,000,000
    dividendShare: "400000.00", // 500,000 × 80 %
    adjustedInvestment: "9800000.00", // 9,000,000 + 1,200,000 − 400,000
    costMethodIncome: "400000.00",
    subsidiaryEndingEquity: "11000000.00", // 10,000,000 + 1,500,000 − 500,000
    nciEnding: "2200000.00", // 11,000,000 − (9,200,000 − 400,000)
    nciIncome: "300000.00", // 1,500,000 − 1,200,000
    unrealizedProfit: "120000.00",
    consolidatedNetIncome: "4380000.00", // 3,000,000 + 1,500,000 − 120,000
    attributableToParent: "4080000.00", // 3,000,000 + 1,200,000 − 120,000
    entries: Object.values(fa13Entries),
  },
};
