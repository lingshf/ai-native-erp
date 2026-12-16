// MA-28 (FAMA-68, D1265): the residual dividend policy against a fixed payout ratio. 丁公司 earned
// 2,000,000.00 this year and needs 1,800,000.00 next year, 60% of it equity under its target
// capital structure: the investment needs 1,080,000.00 of equity, so the residual policy pays
// 920,000.00 and retains 1,080,000.00. A 40% fixed payout pays 800,000.00 and retains
// 1,200,000.00; the residual policy pays 120,000.00 more. The PO's own data in the style of
// textbook examples; every expected value is a hand-calculated constant checked by an
// integer-cent script (design/tasks/FAMA-68-evidence), never computed by the system under test.
import type {
  DividendPolicyContrast,
  DividendPolicyExpectation,
  DividendPolicyIssueCase,
  DividendPolicySampleClaims,
  DividendPolicySampleInputs,
  DividendPolicyScenario,
} from "./dividend-policy-types.ts";

export const ma28Inputs = {
  netIncome: "2000000.00",
  investmentRequirement: "1800000.00",
  targetEquityRatio: "60.00",
  payoutRatio: "40.00",
} as const satisfies DividendPolicySampleInputs;

export type Ma28Change = Partial<DividendPolicySampleInputs>;

/** The sample with some fields changed; the contrasts change only what they say. */
export function withMa28(change: Ma28Change): DividendPolicySampleInputs {
  return { ...ma28Inputs, ...change };
}

/** E, Dr, Rr, Xr, Dp, Rp and Δ, in the result's order. */
export type Ma28Figures = readonly [string, string, string, string, string, string, string];
type Claims = readonly [
  DividendPolicySampleClaims["residual"],
  DividendPolicySampleClaims["comparison"],
];

/** A result from its seven figures and its two claims. */
export function ma28Expectation(
  [e, dr, rr, xr, dp, rp, difference]: Ma28Figures,
  [residual, comparison]: Claims,
): DividendPolicyExpectation {
  return {
    status: "calculated",
    equityNeed: e,
    residualDividend: dr,
    residualRetained: rr,
    externalEquity: xr,
    fixedDividend: dp,
    fixedRetained: rp,
    difference,
    claims: { residual, comparison },
  };
}

/** One contrast: the change, its figures and its claims. */
export const ma28Contrast = (
  change: Ma28Change,
  figures: Ma28Figures,
  claims: Claims,
): DividendPolicyContrast => ({
  inputs: withMa28(change),
  expected: ma28Expectation(figures, claims),
});

export const ma28DividendPolicy: DividendPolicyScenario = {
  id: "MA-28",
  title: "股利政策 / Dividend policy",
  source: "自编，仿教材例题风格",
  references: [{ book: "cpa-caiwu-chengben", chapters: ["股利分配、股票分割与股票回购"] }],
  inputs: ma28Inputs,
  expected: ma28Expectation(
    ["1080000.00", "920000.00", "1080000.00", "0.00", "800000.00", "1200000.00", "120000.00"],
    ["pays", "residual_higher"],
  ),
};

/** Cases n1–n3: the inputs and every field issue they raise, in Tab order. */
export const ma28FieldErrors: readonly DividendPolicyIssueCase[] = [
  { inputs: withMa28({ netIncome: "" }), issues: ["netIncome required"] },
  { inputs: withMa28({ targetEquityRatio: "100.01" }), issues: ["targetEquityRatio out_of_range"] },
  { inputs: withMa28({ netIncome: "-0.01" }), issues: ["netIncome out_of_range"] },
  { inputs: withMa28({ netIncome: "2000000.001" }), issues: ["netIncome invalid"] },
];
