// FA-35 (FAMA-67, D1263): the correction of a prior-period error (CAS 28). This year the company
// finds that last year's depreciation of 500,000.00 was never charged (recorded 0.00). The error
// is material, so it is restated retrospectively through the prior-year profit and loss
// adjustment: at a 25% tax rate income tax expense falls by 125,000.00 and net profit by
// 375,000.00, and with a 10% reserve the opening surplus reserve falls by 37,500.00 and the
// opening undistributed profit by 337,500.00. The PO's own data in the style of textbook
// examples; every expected value is a hand-calculated constant checked by an integer-cent script
// (design/tasks/FAMA-67-evidence), never computed by the system under test.
import type {
  ErrorCorrectionContrast,
  ErrorCorrectionExpectation,
  ErrorCorrectionIssueCase,
  ErrorCorrectionSampleClaims,
  ErrorCorrectionSampleInputs,
  ErrorCorrectionScenario,
} from "./error-correction-types.ts";

export const fa35Inputs = {
  material: "yes",
  recordedExpense: "0.00",
  correctExpense: "500000.00",
  taxRate: "25.00",
  reserveRate: "10.00",
} as const satisfies ErrorCorrectionSampleInputs;

export type Fa35Change = Partial<ErrorCorrectionSampleInputs>;

/** The sample with some fields changed; the contrasts change only what they say. */
export function withFa35(change: Fa35Change): ErrorCorrectionSampleInputs {
  return { ...fa35Inputs, ...change };
}

/** D, T, N, R and U, in the result's order. */
export type Fa35Figures = readonly [string, string, string, string, string];
type Claims = readonly [
  ErrorCorrectionSampleClaims["method"],
  ErrorCorrectionSampleClaims["effect"],
];

/** A result from its five figures and its two claims. */
export function fa35Expectation(
  [d, t, n, r, u]: Fa35Figures,
  [method, effect]: Claims,
): ErrorCorrectionExpectation {
  return {
    status: "calculated",
    expenseAdjustment: d,
    taxExpenseReduction: t,
    netProfitReduction: n,
    surplusReserveReduction: r,
    retainedEarningsReduction: u,
    claims: { method, effect },
  };
}

/** One contrast: the change, its figures and its claims. */
export const fa35Contrast = (
  change: Fa35Change,
  figures: Fa35Figures,
  claims: Claims,
): ErrorCorrectionContrast => ({
  inputs: withFa35(change),
  expected: fa35Expectation(figures, claims),
});

export const fa35ErrorCorrection: ErrorCorrectionScenario = {
  id: "FA-35",
  title: "前期差错更正 / Prior-period error correction",
  source: "自编，仿教材例题风格",
  references: [{ book: "cpa-kuaiji", chapters: ["会计政策、会计估计变更和差错更正"] }],
  inputs: fa35Inputs,
  expected: fa35Expectation(
    ["500000.00", "125000.00", "375000.00", "37500.00", "337500.00"],
    ["retrospective_restatement", "profit_overstated"],
  ),
};

/** Cases n1–n3: the inputs and every field issue they raise, in Tab order. */
export const fa35FieldErrors: readonly ErrorCorrectionIssueCase[] = [
  { inputs: withFa35({ recordedExpense: "" }), issues: ["recordedExpense required"] },
  { inputs: withFa35({ material: "" }), issues: ["material required"] },
  { inputs: withFa35({ taxRate: "100.01" }), issues: ["taxRate out_of_range"] },
  { inputs: withFa35({ correctExpense: "500000.001" }), issues: ["correctExpense invalid"] },
];
