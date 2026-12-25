import type { SignificantFinancingClaims } from "@erp/core/application";

// FAMA-98 (D1364, S63 rule 31): one pattern per value of each of FA-48's two claims, matching
// Chinese and English by a whole sentence (#947: never words the teaching paragraph also holds),
// written here from the task book's 渲染清单 rather than taken from
// significant-financing-claim-text.ts so the tests check the words independently. {n} is an
// amount, a count of years or a rate, never signed; the instruction quotes figures unformatted,
// the demo answer grouped.
const amount = String.raw`[\d,.]+`;
const pattern = (zh: string, en: string) =>
  new RegExp(`${zh}|${en}`.replaceAll("{n}", amount), "u");

export const expedientPatterns = {
  applied: pattern(
    "间隔 {n} 年，不超过一年：采用简化处理，不考虑重大融资成分，" +
      "交易价格即合同对价，不列逐年明细。",
    "An interval of {n} year is a year or less: the financing component is ignored " +
      "and the price is the consideration\\.",
  ),
  notApplied: pattern(
    "间隔 {n} 年，超过一年：按年折现率 {n}% 计算重大融资成分，逐年按实际利率法确认利息。",
    "An interval of {n} years is over a year: the financing component is measured at {n}% " +
      "by the effective interest method\\.",
  ),
} as const;

export const pricePatterns = {
  below: pattern(
    "交易价格 {n} 是合同对价 {n} 按 {n}% 折现 {n} 年的现值，低于合同对价：差额 {n} 为未实现" +
      "融资收益，在 {n} 年内按实际利率法确认为利息收入。",
    "The price {n} is {n} discounted at {n}% for {n} years, below the consideration: " +
      "the difference {n} is interest income over the {n} years\\.",
  ),
  equal: pattern(
    "交易价格 {n} 等于合同对价 {n}：不确认融资成分。",
    "The price {n} equals the consideration {n}: no financing component is recognised\\.",
  ),
  above: pattern(
    "交易价格 {n} 是合同对价 {n} 按 {n}% 计息 {n} 年后的金额，高于合同对价：差额 {n} 在 {n} " +
      "年内按实际利率法确认为利息费用，计入合同负债。",
    "The price {n} is {n} grown at {n}% for {n} years, above the consideration: " +
      "the difference {n} is interest expense over the {n} years, added to the contract " +
      "liability\\.",
  ),
} as const;

const others = <T>(all: Record<string, T>, said: T) =>
  Object.values(all).filter((other) => other !== said);

/** The sentences to say for `result`, and every other one not to. */
export function claimExpectations({ claims }: { readonly claims: SignificantFinancingClaims }) {
  const expedient = expedientPatterns[claims.expedient];
  const price = pricePatterns[claims.price];
  return {
    said: [expedient, price],
    unsaid: [...others(expedientPatterns, expedient), ...others(pricePatterns, price)],
  };
}
