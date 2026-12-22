import type { PortfolioRiskClaims } from "@erp/core/application";

// FAMA-83 (D1322, S63 rule 31): one pattern per claim value, matching its Chinese and English
// wording by a whole branch phrase (#947: never words the teaching paragraph also holds), written
// here rather than taken from portfolio-risk-claim-text.ts so the tests check the words
// independently. Every result is non-negative; only the correlation in the method sentence may
// carry a "-".
const figure = String.raw`[\d,.]+`;
const signed = String.raw`-?[\d.]+`;
const pattern = (source: string) =>
  new RegExp(source.replaceAll("{n}", figure).replaceAll("{rho}", signed), "u");

export const diversificationPatterns = {
  noReduction: pattern(
    "组合标准差 {n}% 等于加权平均标准差 {n}%，按本页口径这一组合没有分散风险。|The {n}% portfolio standard deviation equals the {n}% weighted average, so on this page's basis the portfolio spreads no risk\\.",
  ),
  belowLowerAsset: pattern(
    "组合标准差 {n}% 低于两种证券中较低的标准差 {n}%，按本页口径组合的波动比单独持有任一种证券都小。|The {n}% portfolio standard deviation is below {n}%, the lower of the two securities', so on this page's basis it varies less than either security alone\\.",
  ),
  belowWeightedAverage: pattern(
    "组合标准差 {n}% 低于加权平均标准差 {n}%，但不低于两种证券中较低的标准差 {n}%，按本页口径组合分散了一部分风险。|The {n}% portfolio standard deviation is below the {n}% weighted average but not below {n}%, the lower of the two, so on this page's basis it spreads part of the risk\\.",
  ),
} as const;

/** The method sentence every answer states before the claim, in either language. */
export const methodPattern = pattern(
  "组合预期报酬率 = {n}% × {n}% \\+ {n}% × {n}% = {n}%；组合标准差 = √（{n}%² × {n}%² \\+ {n}%² × {n}%² \\+ 2 × {n}% × {n}% × {rho} × {n}% × {n}%）= {n}%；加权平均标准差 = {n}% × {n}% \\+ {n}% × {n}% = {n}%。|Portfolio return = {n}% × {n}% \\+ {n}% × {n}% = {n}%; portfolio standard deviation = √\\({n}%² × {n}%² \\+ {n}%² × {n}%² \\+ 2 × {n}% × {n}% × {rho} × {n}% × {n}%\\) = {n}%; weighted average standard deviation = {n}% × {n}% \\+ {n}% × {n}% = {n}%\\.",
);

/** The sentence to say for `claims`, and every other one not to. */
export function claimExpectations({ diversification }: PortfolioRiskClaims) {
  const said = diversificationPatterns[diversification];
  return {
    said,
    unsaid: Object.values(diversificationPatterns).filter((other) => other !== said),
  };
}
