import type { FundingNeedForecastClaims } from "@erp/core/application";

// FAMA-70 (D1278, S63 rule 31): one pattern per claim sentence, matching its Chinese and English
// wording by a whole branch phrase (#947: never words the teaching paragraph also holds), written
// here rather than taken from funding-need-forecast-claim-text.ts so the tests check the words
// independently. The Copilot instruction quotes figures unformatted and N with "-", the demo
// answer grouped and with U+2212, so a figure takes either sign.
const figure = String.raw`[\d,.\u2212-]+`;
const pattern = (source: string) => new RegExp(source.replaceAll("{n}", figure), "u");

export const claimPatterns = {
  sales: {
    increase: pattern("预计销售收入比基期增加 {n}|Forecast sales rise by {n}"),
    decrease: pattern("预计销售收入比基期减少 {n}|Forecast sales fall by {n}"),
    unchanged: pattern("预计销售收入与基期相同|Forecast sales equal base sales"),
  },
  financing: {
    need: pattern("还需外部融资 {n}。|; {n} must be raised externally\\."),
    surplus: pattern(
      "资金剩余 {n}，无需外部融资|leaves a surplus of {n}; no external financing is needed",
    ),
    none: pattern("外部融资额为 0\\.00|external financing is 0\\.00"),
  },
} as const;

/** The sentences to say for `claims`, and every other sentence not to. */
export function claimExpectations({ sales, financing }: FundingNeedForecastClaims) {
  const said: RegExp[] = [claimPatterns.sales[sales], claimPatterns.financing[financing]];
  const every = [...Object.values(claimPatterns.sales), ...Object.values(claimPatterns.financing)];
  return { said, unsaid: every.filter((candidate) => !said.includes(candidate)) };
}
