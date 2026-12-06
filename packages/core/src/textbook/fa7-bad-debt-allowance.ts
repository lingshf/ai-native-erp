// FA-7 (FAMA-18, D944): the year-end allowance for doubtful accounts by the ageing method. Own data
// in the style of textbook examples; every expected value is a hand-calculated constant, never
// computed by the system under test (D841). The textbook layer cannot import contracts, so the
// shapes below mirror contracts/bad-debt-allowance.ts instead of importing it.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

interface AgeingBucket {
  readonly label: string;
  readonly balance: string;
  readonly rate: string;
}
export interface BadDebtAllowanceSampleInputs {
  readonly buckets: readonly AgeingBucket[];
  readonly existingAllowance: string;
}
/** Keys and order as the scope's `result`; shown-layer strings, each rounded once. */
export interface BadDebtAllowanceExpectation {
  readonly status: "value";
  readonly buckets: readonly (AgeingBucket & { readonly estimatedLoss: string })[];
  readonly totalReceivables: string;
  readonly requiredAllowance: string;
  readonly existingAllowance: string;
  readonly adjustment: {
    readonly direction: "provision" | "reversal" | "none";
    readonly amount: string;
  };
  readonly netReceivables: string;
  readonly allowanceRatio:
    | { readonly status: "value"; readonly value: string }
    | { readonly status: "notApplicable"; readonly reason: "noReceivables" };
}
export interface BadDebtAllowanceScenario {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  /** The page's fields and the `badDebtAllowance` scope's inputs, as decimal strings. */
  readonly inputs: BadDebtAllowanceSampleInputs;
  readonly expected: BadDebtAllowanceExpectation;
}

export const fa7BadDebtAllowance: BadDebtAllowanceScenario = {
  id: "FA-7",
  title: "年末坏账准备（账龄分析法） / Year-end allowance for doubtful accounts (aging method)",
  source: "自编，仿教材例题风格",
  references: [
    { book: "openstax-fa", chapters: ["9 Accounting for Receivables"] },
    { book: "chuji-shiwu", chapters: ["流动资产（应收款项减值）"] },
    { book: "cpa-kuaiji", chapters: ["金融工具（预期信用损失）"] },
  ],
  inputs: {
    buckets: [
      { label: "未逾期", balance: "180000.00", rate: "1.50" },
      { label: "逾期 1–30 天", balance: "64250.00", rate: "3.00" },
      { label: "逾期 31–90 天", balance: "23333.40", rate: "7.50" },
      { label: "逾期 91–180 天", balance: "9876.55", rate: "20.00" },
      { label: "逾期 180 天以上", balance: "4117.70", rate: "45.00" },
    ],
    existingAllowance: "6800.00",
  },
  expected: {
    status: "value",
    buckets: [
      { label: "未逾期", balance: "180000.00", rate: "1.50", estimatedLoss: "2700.00" },
      { label: "逾期 1–30 天", balance: "64250.00", rate: "3.00", estimatedLoss: "1927.50" },
      // Exactly 1,750.005: the shown layer rounds half away from zero.
      { label: "逾期 31–90 天", balance: "23333.40", rate: "7.50", estimatedLoss: "1750.01" },
      { label: "逾期 91–180 天", balance: "9876.55", rate: "20.00", estimatedLoss: "1975.31" },
      // Exactly 1,852.965.
      { label: "逾期 180 天以上", balance: "4117.70", rate: "45.00", estimatedLoss: "1852.97" },
    ],
    totalReceivables: "281577.65",
    // 2,700 + 1,927.5 + 1,750.005 + 1,975.31 + 1,852.965 = 10,205.78 exactly; the five shown
    // losses add up to 10,205.79.
    requiredAllowance: "10205.78",
    existingAllowance: "6800.00",
    adjustment: { direction: "provision", amount: "3405.78" },
    netReceivables: "271371.87",
    // 10,205.78 ÷ 281,577.65 × 100 = 3.6245…
    allowanceRatio: { status: "value", value: "3.62" },
  },
};

/** The sum of the five shown losses (shown layer), one cent above the required allowance. */
export const fa7ShownLossSum = "10205.79";

const withExisting = (
  existingAllowance: string,
  adjustment: BadDebtAllowanceExpectation["adjustment"],
) => ({
  inputs: { ...fa7BadDebtAllowance.inputs, existingAllowance },
  expected: { ...fa7BadDebtAllowance.expected, existingAllowance, adjustment },
});

/** The same buckets against three other balances before adjustment (shown layer). */
export const fa7Contrasts = {
  // 10,205.78 − 12,000.00 = −1,794.22
  reversal: withExisting("12000.00", { direction: "reversal", amount: "1794.22" }),
  // 10,205.78 − (−500.00) = 10,705.78
  debitBalance: withExisting("-500.00", { direction: "provision", amount: "10705.78" }),
  none: withExisting("10205.78", { direction: "none", amount: "0.00" }),
  noReceivables: {
    inputs: {
      buckets: [{ label: "未逾期", balance: "0.00", rate: "5.00" }],
      existingAllowance: "0.00",
    },
    expected: {
      status: "value",
      buckets: [{ label: "未逾期", balance: "0.00", rate: "5.00", estimatedLoss: "0.00" }],
      totalReceivables: "0.00",
      requiredAllowance: "0.00",
      existingAllowance: "0.00",
      adjustment: { direction: "none", amount: "0.00" },
      netReceivables: "0.00",
      allowanceRatio: { status: "notApplicable", reason: "noReceivables" },
    },
  },
} as const satisfies Record<
  string,
  { inputs: BadDebtAllowanceSampleInputs; expected: BadDebtAllowanceExpectation }
>;
