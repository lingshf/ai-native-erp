import type {
  OptionValuationClaims,
  OptionValuationMoneyness,
  OptionValuationTimeValue,
} from "./option-valuation-claims.ts";
import { type OptionValuationInput, optionValuationFieldText } from "./option-valuation-fields.ts";

// FAMA-78 (D1312 ⑤, S63 rule 31, D1253 ②): the words for each claim value, the detail sentence
// and the teaching paragraph, in Chinese and English, word for word as the PO's recompute script
// (recompute-fama78.py) counts them. The page, the demo answer and the Copilot instruction take
// their sentences from here, chosen only by `result.claims`, so the three surfaces agree.

export type ClaimLanguage = "zh" | "en";
/** The figures the sentences quote, already formatted for the language. */
export interface OptionValuationClaimFigures {
  /** S0 and K, the inputs. */
  readonly stockPrice: string;
  readonly strikePrice: string;
  readonly upPrice: string;
  readonly downPrice: string;
  readonly upPayoff: string;
  readonly downPayoff: string;
  readonly hedgeRatio: string;
  readonly borrowing: string;
  readonly callValue: string;
  readonly upProbability: string;
  readonly putValue: string;
  readonly intrinsicValue: string;
  readonly timeValue: string;
}
type Say = (figures: OptionValuationClaimFigures) => string;
interface Language {
  readonly moneyness: Record<OptionValuationMoneyness, Say>;
  readonly timeValue: Record<OptionValuationTimeValue, Say>;
  readonly detail: Say;
  readonly teaching: readonly string[];
}

const zh: Language = {
  moneyness: {
    inTheMoney: (f) =>
      `现价 ${f.stockPrice} 高于执行价格 ${f.strikePrice}，看涨期权处于实值，内在价值 ${f.intrinsicValue}。`,
    notInTheMoney: (f) =>
      `现价 ${f.stockPrice} 不高于执行价格 ${f.strikePrice}，看涨期权不处于实值，内在价值 ${f.intrinsicValue}。`,
  },
  timeValue: {
    hasTimeValue: (f) => `看涨期权价值 ${f.callValue} 高于内在价值，时间价值 ${f.timeValue}。`,
    noTimeValue: (f) => `看涨期权价值 ${f.callValue} 不高于内在价值，没有时间价值。`,
  },
  detail: (f) =>
    `上行股价 ${f.upPrice}、下行股价 ${f.downPrice}，到期价值 ${f.upPayoff} / ${f.downPayoff}；套期保值比率 ${f.hedgeRatio}，借款 ${f.borrowing}；风险中性上行概率 ${f.upProbability}；看跌期权价值 ${f.putValue}。`,
  teaching: [
    "复制原理：买入 H 股股票并借入 B，组合到期价值与期权相同，期权价值 = H × 股价 − 借款，H = 期权价值差 ÷ 股价差。",
    "风险中性原理：上行概率 p =（无风险利率 + 下行幅度）÷（上行幅度 + 下行幅度），到期价值的期望值按无风险利率折现，与复制原理结果相同。",
    "看跌期权价值由平价关系得到：看跌 = 看涨 − 股价 + 执行价格现值；期权价值 = 内在价值 + 时间价值。",
  ],
};

const en: Language = {
  moneyness: {
    inTheMoney: (f) =>
      `The stock price ${f.stockPrice} is above the strike ${f.strikePrice}, so the call is in the money with intrinsic value ${f.intrinsicValue}.`,
    notInTheMoney: (f) =>
      `The stock price ${f.stockPrice} is not above the strike ${f.strikePrice}, so the call is not in the money; intrinsic value is ${f.intrinsicValue}.`,
  },
  timeValue: {
    hasTimeValue: (f) =>
      `The call is worth ${f.callValue}, above its intrinsic value; time value is ${f.timeValue}.`,
    noTimeValue: (f) =>
      `The call is worth ${f.callValue}, no more than its intrinsic value, so it has no time value.`,
  },
  detail: (f) =>
    `Up price ${f.upPrice}, down price ${f.downPrice}; call payoffs ${f.upPayoff} / ${f.downPayoff}; hedge ratio ${f.hedgeRatio}, borrowing ${f.borrowing}; risk-neutral up probability ${f.upProbability}; put value ${f.putValue}.`,
  teaching: [
    "Replication: buy H shares and borrow B so the portfolio pays what the option pays; option value = H × price − borrowing, with H = payoff spread ÷ price spread.",
    "Risk neutrality: the up probability is p = (risk-free rate + down move) ÷ (up move + down move); discounting the expected payoff at the risk-free rate gives the same value.",
    "Put-call parity gives the put: put = call − stock price + PV of strike; option value = intrinsic value + time value.",
  ],
};

const words = { zh, en } as const;

/** The teaching paragraph's three sentences, the same on every surface. */
export const optionValuationTeaching = (language: ClaimLanguage) => words[language].teaching;

/** The shown result the sentences read, as decimal strings. */
export type OptionValuationClaimSource = Omit<
  OptionValuationClaimFigures,
  "stockPrice" | "strikePrice"
>;
/** The two inputs the sentences quote, as normalised two-place texts. */
export interface OptionValuationClaimInputs {
  readonly stockPrice: string;
  readonly strikePrice: string;
}

/** S0 and K as the sentences quote them, normalised to two places. */
export const optionValuationClaimInputs = (
  input: OptionValuationInput,
): OptionValuationClaimInputs => ({
  stockPrice: optionValuationFieldText("stockPrice", input.stockPrice),
  strikePrice: optionValuationFieldText("strikePrice", input.strikePrice),
});

/**
 * The figures the sentences quote, the amounts passed through `format` (the page groups digits);
 * the hedge ratio and probability are quoted as they are.
 */
export function optionValuationClaimFigures(
  result: OptionValuationClaimSource,
  inputs: OptionValuationClaimInputs,
  format: (value: string) => string = (value) => value,
): OptionValuationClaimFigures {
  return {
    stockPrice: format(inputs.stockPrice),
    strikePrice: format(inputs.strikePrice),
    upPrice: format(result.upPrice),
    downPrice: format(result.downPrice),
    upPayoff: format(result.upPayoff),
    downPayoff: format(result.downPayoff),
    hedgeRatio: result.hedgeRatio,
    borrowing: format(result.borrowing),
    callValue: format(result.callValue),
    upProbability: result.upProbability,
    putValue: format(result.putValue),
    intrinsicValue: format(result.intrinsicValue),
    timeValue: format(result.timeValue),
  };
}

/** The claim sentences — moneyness, then time value — and the detail sentence. */
export function optionValuationClaimText(
  language: ClaimLanguage,
  claims: OptionValuationClaims,
  figures: OptionValuationClaimFigures,
): readonly string[] {
  const table = words[language];
  return [
    table.moneyness[claims.moneyness](figures),
    table.timeValue[claims.timeValue](figures),
    table.detail(figures),
  ];
}
