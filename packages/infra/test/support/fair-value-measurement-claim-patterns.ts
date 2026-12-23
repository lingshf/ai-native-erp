import type { FairValueMeasurementClaims } from "@erp/core/application";

// FAMA-82 (D1321, S63 rule 31): one pattern per claim value, matching its Chinese and English
// wording by a whole branch phrase (#947: never words the teaching paragraph also holds), written
// here rather than taken from fair-value-measurement-claim-text.ts so the tests check the words
// independently. Every figure is positive: the instruction quotes it unformatted, the demo answer
// grouped.
const figure = String.raw`[\d,.]+`;
const market = "[AB]";
const pattern = (source: string) =>
  new RegExp(source.replaceAll("{n}", figure).replaceAll("{m}", market), "u");

export const basisPatterns = {
  principal: pattern(
    "市场 {m} 是主要市场，按其价格 {n} 减运输费用 {n} 计量，公允价值 {n}；本市场的净额 {n} 也不低于市场 {m} 的 {n}。|Market {m} is the principal market, so fair value is its {n} price less {n} transport, {n}; its {n} net is also not below market {m}'s {n}\\.",
  ),
  principalOverAdvantageous: pattern(
    "市场 {m} 是主要市场，按其价格 {n} 减运输费用 {n} 计量，公允价值 {n}；市场 {m} 的净额 {n} 虽高于本市场的 {n}，有主要市场时仍用主要市场。|Market {m} is the principal market, so fair value is its {n} price less {n} transport, {n}; market {m}'s {n} net beats its {n}, but the principal market still applies\\.",
  ),
  mostAdvantageous: pattern(
    "是最有利市场；公允价值为其价格 {n} 减运输费用 {n}，即 {n}，不低于市场 {m} 的 {n}。|Fair value is its {n} price less {n} transport, {n}, not below market {m}'s {n}\\.",
  ),
  mostAdvantageousNotHighest: pattern(
    "是最有利市场；公允价值为其价格 {n} 减运输费用 {n}，即 {n}，低于市场 {m} 的 {n}：交易费用只用来选市场，不计入公允价值。|Fair value is its {n} price less {n} transport, {n}, below market {m}'s {n}: transaction costs only pick the market and are not part of fair value\\.",
  ),
} as const;

/** The sentence to say for `claims`, and every other one not to. */
export function claimExpectations({ basis }: FairValueMeasurementClaims) {
  const said = basisPatterns[basis];
  return { said, unsaid: Object.values(basisPatterns).filter((other) => other !== said) };
}
