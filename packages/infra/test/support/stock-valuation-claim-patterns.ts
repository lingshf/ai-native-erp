import type { StockValuationClaims } from "@erp/core/application";

// FAMA-72 (D1290, S63 rule 31): one pattern per claim sentence, matching its Chinese and English
// wording by a whole branch phrase (#947: never words the teaching paragraph also holds), written
// here rather than taken from stock-valuation-claim-text.ts so the tests check the words
// independently. The Copilot instruction quotes figures unformatted, the demo answer grouped.
const figure = String.raw`[\d,.]+`;
const pattern = (source: string) => new RegExp(source.replaceAll("{n}", figure), "u");

export const claimPatterns = {
  growth: {
    zero: pattern(
      "股利不增长，按零增长模型，股票价值 {n} 等于每年股利除以必要报酬率 {n}%|Dividends do not grow, so under the zero-growth model the share's value of {n} is the yearly dividend",
    ),
    constant: pattern(
      "股利每年按 {n}% 固定增长，按固定增长模型，股票价值 {n} 等于下一年股利|Dividends grow at {n}% a year, so under the constant-growth model the share's value of {n}",
    ),
  },
  decision: {
    worth: pattern(
      "比市场价格 {n} 高 {n}，按本页口径值得购买|{n} above the market price of {n}, so on this page's basis the share is worth buying",
    ),
    notWorth: pattern(
      "比市场价格 {n} 低 {n}，按本页口径不值得购买|{n} below the market price of {n}, so on this page's basis the share is not worth buying",
    ),
    equal: pattern(
      "等于市场价格 {n}，按本页口径买与不买无差别|equals the market price of {n}, so on this page's basis buying makes no difference",
    ),
  },
} as const;

/** The sentences to say for `claims`, and every other sentence not to. */
export function claimExpectations({ growth, decision }: StockValuationClaims) {
  const said: RegExp[] = [claimPatterns.growth[growth], claimPatterns.decision[decision]];
  const every = [...Object.values(claimPatterns.growth), ...Object.values(claimPatterns.decision)];
  return { said, unsaid: every.filter((candidate) => !said.includes(candidate)) };
}
