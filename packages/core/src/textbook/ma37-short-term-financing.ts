// MA-37 (FAMA-81, D1319): the cost of forgoing a cash discount against the effective rate of a
// short-term loan. The supplier offers "2/10, n/30"; the bank lends at a nominal 12% and keeps a
// 20% compensating balance. Forgoing costs 2% ÷ (1 − 2%) × 360 ÷ (30 − 10) = 36.73%; the loan
// costs 12% ÷ (1 − 20%) = 15.00%, so the company borrows and takes the discount. The PO's own
// data in the style of textbook examples; every expected value is a hand-calculated constant
// checked by an exact-fraction script (design/tasks/FAMA-81-evidence), never computed by the
// system under test.
import type {
  ShortTermFinancingContrast,
  ShortTermFinancingExpectation,
  ShortTermFinancingIssueCase,
  ShortTermFinancingSampleChoice,
  ShortTermFinancingSampleInputs,
  ShortTermFinancingScenario,
} from "./short-term-financing-types.ts";

export const ma37Inputs = {
  discountRate: "2.00",
  discountDays: "10",
  creditDays: "30",
  loanRate: "12.00",
  compensatingBalance: "20.00",
} as const satisfies ShortTermFinancingSampleInputs;

export type Ma37Change = Partial<ShortTermFinancingSampleInputs>;

/** The sample with some fields changed; the contrasts change only what they say. */
export function withMa37(change: Ma37Change): ShortTermFinancingSampleInputs {
  return { ...ma37Inputs, ...change };
}

/** C, U and E, the task book's column order. */
export type Ma37Rates = readonly [string, string, string];

/** A result from its three rates and its claim. */
export function ma37Expectation(
  [forgoCost, usableShare, effectiveLoanRate]: Ma37Rates,
  financing: ShortTermFinancingSampleChoice,
): ShortTermFinancingExpectation {
  return {
    status: "calculated",
    forgoCost,
    usableShare,
    effectiveLoanRate,
    claims: { financing },
  };
}

/** One contrast: the change, its rates and its claim. */
export const ma37Contrast = (
  change: Ma37Change,
  rates: Ma37Rates,
  financing: ShortTermFinancingSampleChoice,
): ShortTermFinancingContrast => ({
  inputs: withMa37(change),
  expected: ma37Expectation(rates, financing),
});

export const ma37ShortTermFinancing: ShortTermFinancingScenario = {
  id: "MA-37",
  title: "短期筹资决策 / Short-term financing",
  source: "自编，仿教材例题风格",
  // MA-26's chapter, so the sample joins its group after MA-26 (D1319 ①).
  references: [{ book: "cpa-caiwu-chengben", chapters: ["营运资本管理"] }],
  inputs: ma37Inputs,
  expected: ma37Expectation(["36.73", "80.00", "15.00"], "borrowToTakeDiscount"),
};

/** 21 characters: one past the length rule. */
const twentyOne = "20.00".padStart(21, "0");

/** Cases n1–n4 and more: the inputs and every field issue they raise, in Tab order. */
export const ma37FieldErrors: readonly ShortTermFinancingIssueCase[] = [
  { inputs: withMa37({ creditDays: "30.5" }), issues: ["creditDays invalid"] },
  { inputs: withMa37({ discountRate: "0" }), issues: ["discountRate out_of_range"] },
  { inputs: withMa37({ loanRate: "12%" }), issues: ["loanRate invalid"] },
  { inputs: withMa37({ compensatingBalance: "" }), issues: ["compensatingBalance required"] },
  { inputs: withMa37({ creditDays: "30.0" }), issues: ["creditDays invalid"] },
  { inputs: withMa37({ discountDays: "-0" }), issues: ["discountDays invalid"] },
  { inputs: withMa37({ discountRate: "100" }), issues: ["discountRate out_of_range"] },
  {
    inputs: withMa37({ compensatingBalance: "100" }),
    issues: ["compensatingBalance out_of_range"],
  },
  { inputs: withMa37({ loanRate: "100.01" }), issues: ["loanRate out_of_range"] },
  { inputs: withMa37({ loanRate: "12.001" }), issues: ["loanRate invalid"] },
  { inputs: withMa37({ creditDays: "0" }), issues: ["creditDays out_of_range"] },
  { inputs: withMa37({ discountDays: "366" }), issues: ["discountDays out_of_range"] },
  { inputs: withMa37({ compensatingBalance: twentyOne }), issues: ["compensatingBalance invalid"] },
  // With a field issue the whole-set rule is not judged.
  {
    inputs: withMa37({ creditDays: "10", loanRate: "" }),
    issues: ["loanRate required"],
  },
  {
    inputs: withMa37({ discountRate: "", creditDays: "30.5", compensatingBalance: "20%" }),
    issues: ["discountRate required", "creditDays invalid", "compensatingBalance invalid"],
  },
];

/** Case e: a credit period not after the discount period breaks the whole-set rule. */
export const ma37RuleBreaks: readonly ShortTermFinancingIssueCase[] = [
  { inputs: withMa37({ creditDays: "10" }), issues: ["credit_not_after_discount"] },
  {
    inputs: withMa37({ discountDays: "365", creditDays: "1" }),
    issues: ["credit_not_after_discount"],
  },
];
