import type {
  StockValuationClaims,
  StockValuationDecision,
  StockValuationGrowth,
} from "./stock-valuation-claims.ts";

// FAMA-72 (D1290 ⑤, S63 rule 31, D1253 ②): the words for each claim value and the teaching
// paragraph, in Chinese and English. The page, the demo answer and the Copilot instruction take
// their sentences from here, chosen only by `result.claims`, so the three surfaces cannot say
// different things. D is quoted unsigned (the words carry the direction); g and rs are
// percentages normalised to two places.

export type ClaimLanguage = "zh" | "en";
/** The figures the sentences quote, already formatted for the language. */
export interface StockValuationClaimFigures {
  /** V. */
  readonly shareValue: string;
  /** g, without the percent sign. */
  readonly growthRate: string;
  /** rs, without the percent sign. */
  readonly requiredReturn: string;
  /** P. */
  readonly price: string;
  /** |D|. */
  readonly valueLessPriceSize: string;
}
type Say = (figures: StockValuationClaimFigures) => string;
interface Language {
  readonly growth: Record<StockValuationGrowth, Say>;
  readonly decision: Record<StockValuationDecision, Say>;
  readonly teaching: readonly string[];
}

const zh: Language = {
  growth: {
    zero: (f) =>
      `股利不增长，按零增长模型，股票价值 ${f.shareValue} 等于每年股利除以必要报酬率 ${f.requiredReturn}%。`,
    constant: (f) =>
      `股利每年按 ${f.growthRate}% 固定增长，按固定增长模型，股票价值 ${f.shareValue} 等于下一年股利除以必要报酬率 ${f.requiredReturn}% 与增长率之差。`,
  },
  decision: {
    worth: (f) => `股票价值比市场价格 ${f.price} 高 ${f.valueLessPriceSize}，按本页口径值得购买。`,
    notWorth: (f) =>
      `股票价值比市场价格 ${f.price} 低 ${f.valueLessPriceSize}，按本页口径不值得购买。`,
    equal: (f) => `股票价值等于市场价格 ${f.price}，按本页口径买与不买无差别。`,
  },
  teaching: [
    "股票价值等于未来各年股利按必要报酬率折成的现值之和。",
    "股利每年按固定比率增长且增长率低于必要报酬率时，股票价值等于下一年股利除以两者之差；增长率为零时，等于每年股利除以必要报酬率。",
    "股票价值高于市场价格时值得购买，低于市场价格时不值得购买。",
  ],
};

const en: Language = {
  growth: {
    zero: (f) =>
      `Dividends do not grow, so under the zero-growth model the share's value of ${f.shareValue} is the yearly dividend divided by the required return of ${f.requiredReturn}%.`,
    constant: (f) =>
      `Dividends grow at ${f.growthRate}% a year, so under the constant-growth model the share's value of ${f.shareValue} is next year's dividend divided by the required return of ${f.requiredReturn}% less the growth rate.`,
  },
  decision: {
    worth: (f) =>
      `The value is ${f.valueLessPriceSize} above the market price of ${f.price}, so on this page's basis the share is worth buying.`,
    notWorth: (f) =>
      `The value is ${f.valueLessPriceSize} below the market price of ${f.price}, so on this page's basis the share is not worth buying.`,
    equal: (f) =>
      `The value equals the market price of ${f.price}, so on this page's basis buying makes no difference.`,
  },
  teaching: [
    "A share's value is the present value, at the required return, of all its future dividends.",
    "When dividends grow at a constant rate below the required return, the value is next year's dividend divided by the difference; with zero growth it is the yearly dividend divided by the required return.",
    "The share is worth buying when its value is above the market price, and not when it is below.",
  ],
};

const words = { zh, en } as const;

/** The teaching paragraph's three sentences, the same on every surface. */
export const stockValuationTeaching = (language: ClaimLanguage) => words[language].teaching;

/** The shown result the sentences read; amounts as decimal strings. */
export interface StockValuationClaimSource {
  readonly shareValue: string;
  readonly valueLessPrice: string;
}

/** The inputs the sentences quote, as normalised two-place texts. */
export interface StockValuationClaimInputs {
  readonly growthRate: string;
  readonly requiredReturn: string;
  readonly price: string;
}

const unsigned = (value: string) => value.replace(/^-/u, "");

/**
 * The figures the sentences quote: amounts passed through `format` (the page groups digits);
 * the rates are quoted as given.
 */
export function stockValuationClaimFigures(
  result: StockValuationClaimSource,
  inputs: StockValuationClaimInputs,
  format: (value: string) => string = (value) => value,
): StockValuationClaimFigures {
  return {
    shareValue: format(result.shareValue),
    growthRate: inputs.growthRate,
    requiredReturn: inputs.requiredReturn,
    price: format(inputs.price),
    valueLessPriceSize: format(unsigned(result.valueLessPrice)),
  };
}

/** The claim sentences: the valuation model, then the purchase decision. */
export function stockValuationClaimText(
  language: ClaimLanguage,
  claims: StockValuationClaims,
  figures: StockValuationClaimFigures,
): readonly string[] {
  const table = words[language];
  return [table.growth[claims.growth](figures), table.decision[claims.decision](figures)];
}
