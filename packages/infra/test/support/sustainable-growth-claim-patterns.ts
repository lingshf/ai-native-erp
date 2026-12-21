import type { SustainableGrowthClaims } from "@erp/core/application";

// FAMA-80 (D1316, S63 rule 31): one pattern per claim value, matching its Chinese and English
// wording by a whole branch phrase (#947: never words the teaching paragraph also holds), written
// here rather than taken from sustainable-growth-claim-text.ts so the tests check the words
// independently. Every figure is non-negative: the instruction quotes it unformatted, the demo
// answer grouped.
const figure = String.raw`[\d,.]+`;
const pattern = (source: string) => new RegExp(source.replaceAll("{n}", figure), "u");

export const gapPatterns = {
  within: pattern(
    "计划增长率 {n}% 不超过可持续增长率 {n}%，不必增发新股或改变经营效率、财务政策。|Planned growth of {n}% does not exceed the {n}% sustainable rate, so no new shares or change in efficiency or financial policy is needed\\.",
  ),
  retentionCloses: pattern(
    "计划增长率 {n}% 超过可持续增长率 {n}%；其他比率不变时，利润留存率需提高到 {n}%。|Planned growth of {n}% exceeds the {n}% sustainable rate; with the other ratios unchanged, retention must rise to {n}%\\.",
  ),
  retentionCannotClose: pattern(
    "计划增长率 {n}% 超过可持续增长率 {n}%；其他比率不变时所需利润留存率 {n}% 超过 100%，只提高留存做不到，需提高经营效率、财务杠杆或增发新股。|Planned growth of {n}% exceeds the {n}% sustainable rate; with the other ratios unchanged it needs retention of {n}%, above 100%, so the company must improve efficiency, raise leverage or issue shares\\.",
  ),
} as const;

/** The method sentence every answer states before the claim, in either language. */
export const methodPattern = pattern(
  "权益净利率为 {n}%，可持续增长率 = {n}% × {n}% ÷（1 − {n}% × {n}%）= {n}%。|Return on equity is {n}%, so the sustainable growth rate is {n}% × {n}% ÷ \\(1 − {n}% × {n}%\\) = {n}%\\.",
);

/** The sentence to say for `claims`, and every other one not to. */
export function claimExpectations({ gap }: SustainableGrowthClaims) {
  const said = gapPatterns[gap];
  return { said, unsaid: Object.values(gapPatterns).filter((candidate) => candidate !== said) };
}
