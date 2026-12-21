import type { EnterpriseValuationClaims } from "@erp/core/application";

// FAMA-73 (D1299, S63 rule 31): one pattern per claim sentence, matching its Chinese and English
// wording by a whole branch phrase (#947: never words the teaching paragraph also holds), written
// here rather than taken from enterprise-valuation-claim-text.ts so the tests check the words
// independently. Amounts are signed: the Copilot instruction quotes them unformatted with "-",
// the demo answer grouped with "−" (U+2212).
const figure = String.raw`[-\u2212]?[\d,.]+`;
const pattern = (source: string) => new RegExp(source.replaceAll("{n}", figure), "u");

export const claimPatterns = {
  terminal: {
    dominant: pattern(
      "终值现值 {n} 高于预测期现金流量现值合计 {n}，企业价值主要来自预测期以后|present value of {n} is above the {n} total present value of the forecast years, so most of the value comes after them",
    ),
    notDominant: pattern(
      "终值现值 {n} 不高于预测期现金流量现值合计 {n}，企业价值主要不是来自预测期以后|present value of {n} is not above the {n} total present value of the forecast years, so most of the value does not come after them",
    ),
  },
  equity: {
    positive: pattern(
      "减去净债务 {n}，股权价值为 {n}。|less net debt of {n} gives an equity value of {n}\\.(?:\\s|$)",
    ),
    nonPositive: pattern(
      "股权价值为 {n}，不大于零，按本页口径股权没有价值|gives an equity value of {n}; at zero or below, the equity has no value on this page's basis",
    ),
  },
} as const;

/** The sentences to say for `claims`, and every other sentence not to. */
export function claimExpectations({ terminal, equity }: EnterpriseValuationClaims) {
  const said: RegExp[] = [claimPatterns.terminal[terminal], claimPatterns.equity[equity]];
  const every = [...Object.values(claimPatterns.terminal), ...Object.values(claimPatterns.equity)];
  return { said, unsaid: every.filter((candidate) => !said.includes(candidate)) };
}
