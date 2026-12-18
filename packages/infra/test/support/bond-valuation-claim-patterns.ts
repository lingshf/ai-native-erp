import type { BondValuationClaims } from "@erp/core/application";

// FAMA-71 (D1285, S63 rule 31): one pattern per claim sentence, matching its Chinese and English
// wording by a whole branch phrase (#947: never words the teaching paragraph also holds), written
// here rather than taken from bond-valuation-claim-text.ts so the tests check the words
// independently. The Copilot instruction quotes figures unformatted, the demo answer grouped.
const figure = String.raw`[\d,.]+`;
const pattern = (source: string) => new RegExp(source.replaceAll("{n}", figure), "u");

export const claimPatterns = {
  pricing: {
    premium: pattern(
      "债券价值 {n} 高于面值 {n}，按溢价估值|value of {n} is above its face value of {n}, so it is valued at a premium",
    ),
    par: pattern(
      "债券价值 {n} 等于面值 {n}，按平价估值|value of {n} equals its face value of {n}, so it is valued at par",
    ),
    discount: pattern(
      "债券价值 {n} 低于面值 {n}，按折价估值|value of {n} is below its face value of {n}, so it is valued at a discount",
    ),
  },
  decision: {
    worth: pattern(
      "比市场价格 {n} 高 {n}，按本页口径值得购买|{n} above the market price of {n}, so on this page's basis the bond is worth buying",
    ),
    notWorth: pattern(
      "比市场价格 {n} 低 {n}，按本页口径不值得购买|{n} below the market price of {n}, so on this page's basis the bond is not worth buying",
    ),
    equal: pattern(
      "等于市场价格 {n}，按本页口径买与不买无差别|equals the market price of {n}, so on this page's basis buying makes no difference",
    ),
  },
} as const;

/** The sentences to say for `claims`, and every other sentence not to. */
export function claimExpectations({ pricing, decision }: BondValuationClaims) {
  const said: RegExp[] = [claimPatterns.pricing[pricing], claimPatterns.decision[decision]];
  const every = [...Object.values(claimPatterns.pricing), ...Object.values(claimPatterns.decision)];
  return { said, unsaid: every.filter((candidate) => !said.includes(candidate)) };
}
