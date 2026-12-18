import type {
  BondValuationClaims,
  BondValuationDecision,
  BondValuationPricing,
} from "./bond-valuation-claims.ts";

// FAMA-71 (D1285 ④, S63 rule 31, D1253 ②): the words for each claim value and the teaching
// paragraph, in Chinese and English. The page, the demo answer and the Copilot instruction take
// their sentences from here, chosen only by `result.claims`, so the three surfaces cannot say
// different things. D is quoted unsigned (the words carry the direction).

export type ClaimLanguage = "zh" | "en";
/** The figures the sentences quote, already formatted for the language. */
export interface BondValuationClaimFigures {
  /** V. */
  readonly bondValue: string;
  /** M. */
  readonly faceValue: string;
  /** P. */
  readonly price: string;
  /** |D|. */
  readonly valueLessPriceSize: string;
}
type Say = (figures: BondValuationClaimFigures) => string;
interface Language {
  readonly pricing: Record<BondValuationPricing, Say>;
  readonly decision: Record<BondValuationDecision, Say>;
  readonly teaching: readonly string[];
}

const zh: Language = {
  pricing: {
    premium: (f) => `债券价值 ${f.bondValue} 高于面值 ${f.faceValue}，按溢价估值。`,
    par: (f) => `债券价值 ${f.bondValue} 等于面值 ${f.faceValue}，按平价估值。`,
    discount: (f) => `债券价值 ${f.bondValue} 低于面值 ${f.faceValue}，按折价估值。`,
  },
  decision: {
    worth: (f) => `债券价值比市场价格 ${f.price} 高 ${f.valueLessPriceSize}，按本页口径值得购买。`,
    notWorth: (f) =>
      `债券价值比市场价格 ${f.price} 低 ${f.valueLessPriceSize}，按本页口径不值得购买。`,
    equal: (f) => `债券价值等于市场价格 ${f.price}，按本页口径买与不买无差别。`,
  },
  teaching: [
    "债券价值等于未来各年利息和到期本金按折现率折成的现值之和。",
    "票面利率高于折现率时，债券价值高于面值（溢价）；两者相等时等于面值（平价）；票面利率较低时低于面值（折价）。",
    "债券价值高于市场价格时值得购买，低于市场价格时不值得购买。",
  ],
};

const en: Language = {
  pricing: {
    premium: (f) =>
      `The bond's value of ${f.bondValue} is above its face value of ${f.faceValue}, so it is valued at a premium.`,
    par: (f) =>
      `The bond's value of ${f.bondValue} equals its face value of ${f.faceValue}, so it is valued at par.`,
    discount: (f) =>
      `The bond's value of ${f.bondValue} is below its face value of ${f.faceValue}, so it is valued at a discount.`,
  },
  decision: {
    worth: (f) =>
      `The value is ${f.valueLessPriceSize} above the market price of ${f.price}, so on this page's basis the bond is worth buying.`,
    notWorth: (f) =>
      `The value is ${f.valueLessPriceSize} below the market price of ${f.price}, so on this page's basis the bond is not worth buying.`,
    equal: (f) =>
      `The value equals the market price of ${f.price}, so on this page's basis buying makes no difference.`,
  },
  teaching: [
    "A bond's value is the present value, at the discount rate, of its yearly interest and of the principal repaid at maturity.",
    "A coupon rate above the discount rate puts the value above face value (a premium); equal rates give par; a lower coupon rate gives a discount.",
    "The bond is worth buying when its value is above the market price, and not when it is below.",
  ],
};

const words = { zh, en } as const;

/** The teaching paragraph's three sentences, the same on every surface. */
export const bondValuationTeaching = (language: ClaimLanguage) => words[language].teaching;

/** The shown result the sentences read; amounts as decimal strings. */
export interface BondValuationClaimSource {
  readonly bondValue: string;
  readonly valueLessPrice: string;
}

const unsigned = (value: string) => value.replace(/^-/u, "");

/**
 * The figures the sentences quote: amounts passed through `format` (the page groups digits);
 * M and P are the inputs' normalised texts.
 */
export function bondValuationClaimFigures(
  result: BondValuationClaimSource,
  inputs: { readonly faceValue: string; readonly price: string },
  format: (value: string) => string = (value) => value,
): BondValuationClaimFigures {
  return {
    bondValue: format(result.bondValue),
    faceValue: format(inputs.faceValue),
    price: format(inputs.price),
    valueLessPriceSize: format(unsigned(result.valueLessPrice)),
  };
}

/** The claim sentences: pricing against face value, then the purchase decision. */
export function bondValuationClaimText(
  language: ClaimLanguage,
  claims: BondValuationClaims,
  figures: BondValuationClaimFigures,
): readonly string[] {
  const table = words[language];
  return [table.pricing[claims.pricing](figures), table.decision[claims.decision](figures)];
}
