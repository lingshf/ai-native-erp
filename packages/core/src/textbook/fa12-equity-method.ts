// FA-12 (FAMA-30, D1042): a 30 % associate under the equity method. The cost is below the share
// of the investee's fair net assets (a bargain), and in the year the investee earns a profit, has
// other comprehensive income and declares a cash dividend. Own data in the style of textbook
// examples; every expected value is a hand-calculated constant, never computed by the system under
// test (D841).
import type {
  EquityMethodEntryExpectation,
  EquityMethodSampleAccount,
  EquityMethodScenario,
} from "./equity-method-types.ts";

type Step = EquityMethodEntryExpectation["step"];
/** One preview entry: step, debit, credit, amount. */
export const entry = (
  step: Step,
  debit: EquityMethodSampleAccount,
  credit: EquityMethodSampleAccount,
  amount: string,
): EquityMethodEntryExpectation => ({ step, debit, credit, amount });

/** The sample's five entries, named so the contrasts can reuse the ones they share. */
export const fa12Entries = {
  acquisition: entry("acquisition", "ltiCost", "bank", "3000000.00"),
  bargainGain: entry("bargainGain", "ltiCost", "nonOperatingIncome", "600000.00"),
  oci: entry("oci", "ltiOci", "oci", "150000.00"),
  dividends: entry("dividends", "dividendsReceivable", "ltiIncomeAdjustment", "240000.00"),
  netIncome: entry("netIncome", "ltiIncomeAdjustment", "investmentIncome", "600000.00"),
} as const;

export const fa12EquityMethod: EquityMethodScenario = {
  id: "FA-12",
  title:
    "对联营企业的长期股权投资（权益法） / A long-term investment in an associate (equity method)",
  source: "自编，仿教材例题风格",
  references: [
    { book: "openstax-fa", chapters: ["Investments: the equity method"] },
    { book: "cpa-kuaiji", chapters: ["长期股权投资"] },
  ],
  inputs: {
    cost: "3000000.00",
    investeeFairNetAssets: "12000000.00",
    ownershipPercent: "30.00",
    investeeNetIncome: "2000000.00",
    investeeOci: "500000.00",
    investeeDividends: "800000.00",
  },
  expected: {
    status: "ok",
    shareOfFairValue: "3600000.00", // 12,000,000 × 30 %
    goodwillEffect: "bargain", // cost 3,000,000 < 3,600,000
    bargainGain: "600000.00", // 3,600,000 − 3,000,000, to non-operating income
    implicitGoodwill: "0.00",
    initialCarrying: "3600000.00", // raised to the share
    ociShare: "150000.00", // 500,000 × 30 %
    dividendShare: "240000.00", // 800,000 × 30 %
    carryingBeforeIncome: "3510000.00", // 3,600,000 + 150,000 − 240,000
    incomeShare: "600000.00", // 2,000,000 × 30 %
    recognizedIncome: "600000.00",
    unrecognizedLoss: "0.00",
    endingCarrying: "4110000.00", // 3,510,000 + 600,000
    // 3,600,000 + (600,000 − 240,000) + 150,000 = 4,110,000
    components: { cost: "3600000.00", incomeAdjustment: "360000.00", oci: "150000.00" },
    profitImpact: "1200000.00", // 600,000 bargain + 600,000 income
    costMethod: { carrying: "3000000.00", investmentIncome: "240000.00" },
    entries: Object.values(fa12Entries),
  },
};
