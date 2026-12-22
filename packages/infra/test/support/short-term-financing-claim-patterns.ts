import type { ShortTermFinancingClaims } from "@erp/core/application";

// FAMA-81 (D1319, S63 rule 31): one pattern per claim value, matching its Chinese and English
// wording by a whole branch phrase (#947: never words the teaching paragraph also holds), written
// here rather than taken from short-term-financing-claim-text.ts so the tests check the words
// independently. Every figure is non-negative: the instruction quotes it unformatted, the demo
// answer grouped.
const figure = String.raw`[\d,.]+`;
const pattern = (source: string) => new RegExp(source.replaceAll("{n}", figure), "u");

export const financingPatterns = {
  borrowToTakeDiscount: pattern(
    "放弃现金折扣的成本 {n}% 高于短期借款实际利率 {n}%，按本页口径应借入短期借款，在折扣期内付款享受折扣。|The {n}% cost of forgoing the discount is above the {n}% effective loan rate, so on this page's basis the company should borrow and pay within the discount period\\.",
  ),
  forgoDiscount: pattern(
    "放弃现金折扣的成本 {n}% 低于短期借款实际利率 {n}%，按本页口径应放弃折扣，在信用期末付款。|The {n}% cost of forgoing the discount is below the {n}% effective loan rate, so on this page's basis the company should forgo the discount and pay at the end of the credit period\\.",
  ),
  indifferent: pattern(
    "放弃现金折扣的成本与短期借款实际利率相等，都是 {n}%，按本页口径两种做法成本相同。|The cost of forgoing the discount equals the effective loan rate at {n}%, so on this page's basis both choices cost the same\\.",
  ),
} as const;

/** The method sentence every answer states before the claim, in either language. */
export const methodPattern = pattern(
  "放弃现金折扣的成本 = {n}% ÷（1 − {n}%）× 360 ÷（{n} − {n}）= {n}%；短期借款实际利率 = {n}% ÷（1 − {n}%）= {n}%。|Cost of forgoing the discount = {n}% ÷ \\(1 − {n}%\\) × 360 ÷ \\({n} − {n}\\) = {n}%; effective loan rate = {n}% ÷ \\(1 − {n}%\\) = {n}%\\.",
);

/** The sentence to say for `claims`, and every other one not to. */
export function claimExpectations({ financing }: ShortTermFinancingClaims) {
  const said = financingPatterns[financing];
  return { said, unsaid: Object.values(financingPatterns).filter((other) => other !== said) };
}
