import type { ConvertibleBondClaims } from "@erp/core/application";

// FAMA-85 (D1327, S63 rule 31): one pattern per claim value, matching its Chinese and English
// wording by a whole branch phrase (#947: never words the teaching paragraph also holds), written
// here rather than taken from convertible-bond-claim-text.ts so the tests check the words
// independently. No result is negative; amounts may be grouped, the years are whole.
const figure = String.raw`[\d,.]+`;
const year = String.raw`\d+`;
const pattern = (source: string) =>
  new RegExp(source.replaceAll("{n}", figure).replaceAll("{k}", year), "u");

export const conversionPatterns = {
  convert: pattern(
    "第 {k} 年末转换价值 {n} 高于赎回价格 {n}，投资者选择转换。|At year {k} the conversion value {n} is above the call price {n}, so the investor converts\\.",
  ),
  redeem: pattern(
    "第 {k} 年末转换价值 {n} 不高于赎回价格 {n}，投资者接受赎回。|At year {k} the conversion value {n} is not above the call price {n}, so the investor takes the call price\\.",
  ),
} as const;

export const rangePatterns = {
  within: pattern(
    "按本页口径，税前筹资成本 {n}% 高于普通债券利率 {n}%、低于税前股权成本 {n}%，在可接受区间内。|On this page's basis, the pre-tax cost {n}% is above the straight-bond rate {n}% and below the pre-tax cost of equity {n}%: within the acceptable range\\.",
  ),
  tooLow: pattern(
    "按本页口径，税前筹资成本 {n}% 不高于普通债券利率 {n}%，投资者不会购买；需提高票面利率或转换比率。|On this page's basis, the pre-tax cost {n}% is not above the straight-bond rate {n}%, so investors will not buy; raise the coupon or the conversion ratio\\.",
  ),
  tooHigh: pattern(
    "按本页口径，税前筹资成本 {n}% 不低于税前股权成本 {n}%，发行人不会发行；需降低票面利率或转换比率。|On this page's basis, the pre-tax cost {n}% is not below the pre-tax cost of equity {n}%, so the issuer will not issue; lower the coupon or the conversion ratio\\.",
  ),
} as const;

/** The method sentence every answer states before the claims, in either language. */
export const methodPattern = pattern(
  "每年利息 {n}，第 {k} 年末底线价值 {n}；投资者现金流的内含报酬率即税前筹资成本 {n}%；税前股权成本 = {n}% ÷（1 − {n}%）= {n}%。|Coupon {n} a year; floor value {n} at year {k}; the investor's IRR, the pre-tax cost, is {n}%; pre-tax cost of equity = {n}% ÷ \\(1 − {n}%\\) = {n}%\\.",
);

/** The two sentences to say for `claims`, and every other one not to. */
export function claimExpectations({ conversion, range }: ConvertibleBondClaims) {
  const said = [conversionPatterns[conversion], rangePatterns[range]];
  const others = [...Object.values(conversionPatterns), ...Object.values(rangePatterns)];
  return { said, unsaid: others.filter((other) => !said.includes(other)) };
}
