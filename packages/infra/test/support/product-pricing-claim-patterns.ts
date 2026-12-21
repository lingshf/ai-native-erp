import type { ProductPricingClaims } from "@erp/core/application";

// FAMA-76 (D1310, S63 rule 31): one pattern per claim sentence, matching its Chinese and English
// wording by a whole branch phrase (#947: never words the teaching paragraph also holds), written
// here rather than taken from product-pricing-claim-text.ts so the tests check the words
// independently. Amounts are signed: the Copilot instruction quotes them unformatted with "-",
// the demo answer grouped with "−" (U+2212).
const figure = String.raw`[-\u2212]?[\d,.]+`;
const pattern = (source: string) => new RegExp(source.replaceAll("{n}", figure), "u");

export const claimPatterns = {
  gap: {
    aboveTarget: pattern(
      "单位制造成本 {n} 高于目标成本 {n}，要降低 {n} 才能达到目标利润。|unit manufacturing cost of {n} is above the target cost of {n}, so it must fall by {n} to reach the target profit\\.",
    ),
    withinTarget: pattern(
      "单位制造成本 {n} 不高于目标成本 {n}，按目标价格能达到目标利润。|unit manufacturing cost of {n} is not above the target cost of {n}, so the target price earns the target profit\\.",
    ),
  },
  fullPrice: {
    aboveMarket: pattern(
      "完全成本加成价格 {n} 高于目标价格 {n}。|full-cost-plus price of {n} is above the target price of {n}\\.",
    ),
    notAboveMarket: pattern(
      "完全成本加成价格 {n} 不高于目标价格 {n}。|full-cost-plus price of {n} is not above the target price of {n}\\.",
    ),
  },
} as const;

/** The sentences to say for `claims`, and every other sentence not to. */
export function claimExpectations({ gap, fullPrice }: ProductPricingClaims) {
  const said: RegExp[] = [claimPatterns.gap[gap], claimPatterns.fullPrice[fullPrice]];
  const every = [...Object.values(claimPatterns.gap), ...Object.values(claimPatterns.fullPrice)];
  return { said, unsaid: every.filter((candidate) => !said.includes(candidate)) };
}
