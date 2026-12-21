import type { OptionValuationClaims } from "@erp/core/application";

// FAMA-78 (D1312, S63 rule 31): one pattern per claim sentence, matching its Chinese and English
// wording by a whole branch phrase (#947: never words the teaching paragraph also holds), written
// here rather than taken from option-valuation-claim-text.ts so the tests check the words
// independently. Every figure is non-negative: the instruction quotes it unformatted, the demo
// answer grouped.
const figure = String.raw`[\d,.]+`;
const pattern = (source: string) => new RegExp(source.replaceAll("{n}", figure), "u");

export const claimPatterns = {
  moneyness: {
    inTheMoney: pattern(
      "现价 {n} 高于执行价格 {n}，看涨期权处于实值，内在价值 {n}。|stock price {n} is above the strike {n}, so the call is in the money with intrinsic value {n}\\.",
    ),
    notInTheMoney: pattern(
      "现价 {n} 不高于执行价格 {n}，看涨期权不处于实值，内在价值 {n}。|stock price {n} is not above the strike {n}, so the call is not in the money; intrinsic value is {n}\\.",
    ),
  },
  timeValue: {
    hasTimeValue: pattern(
      "看涨期权价值 {n} 高于内在价值，时间价值 {n}。|call is worth {n}, above its intrinsic value; time value is {n}\\.",
    ),
    noTimeValue: pattern(
      "看涨期权价值 {n} 不高于内在价值，没有时间价值。|call is worth {n}, no more than its intrinsic value, so it has no time value\\.",
    ),
  },
} as const;

/** The detail sentence every answer ends its body with, in either language. */
export const detailPattern = pattern(
  "上行股价 {n}、下行股价 {n}，到期价值 {n} / {n}；套期保值比率 {n}，借款 {n}；风险中性上行概率 {n}；看跌期权价值 {n}。|Up price {n}, down price {n}; call payoffs {n} / {n}; hedge ratio {n}, borrowing {n}; risk-neutral up probability {n}; put value {n}\\.",
);

/** The sentences to say for `claims`, and every other sentence not to. */
export function claimExpectations({ moneyness, timeValue }: OptionValuationClaims) {
  const said: RegExp[] = [claimPatterns.moneyness[moneyness], claimPatterns.timeValue[timeValue]];
  const every = [
    ...Object.values(claimPatterns.moneyness),
    ...Object.values(claimPatterns.timeValue),
  ];
  return { said, unsaid: every.filter((candidate) => !said.includes(candidate)) };
}
