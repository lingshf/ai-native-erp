import type {
  ConvertibleBondClaims,
  ConvertibleBondConversion,
  ConvertibleBondRange,
} from "./convertible-bond-claims.ts";
import {
  type ConvertibleBondField,
  type ConvertibleBondFinancingInput,
  convertibleBondAmountFields,
  convertibleBondFieldText,
  convertibleBondFields,
} from "./convertible-bond-fields.ts";

// FAMA-85 (D1327 ⑤, S63 rule 31, D1253 ②): the words for each claim value, the method sentence
// and the teaching paragraph, in Chinese and English, word for word as the PO's recompute script
// (recompute-fama85.py) counts them. The page, the demo answer and the Copilot instruction take
// their sentences from here, chosen only by `result.claims`. Amounts and the conversion ratio are
// grouped by `format`; percentages keep two places without grouping; the years are whole.

export type ClaimLanguage = "zh" | "en";
/** The shown results the sentences quote, as decimal strings. */
export interface ConvertibleBondClaimSource {
  readonly coupon: string;
  readonly conversionValueAtCall: string;
  readonly floorValueAtCall: string;
  readonly preTaxCost: string;
  readonly preTaxEquityCost: string;
}
/** The twelve inputs and the quoted results, formatted for the language, no "%". */
export type ConvertibleBondClaimFigures = Readonly<
  Record<ConvertibleBondField | keyof ConvertibleBondClaimSource, string>
>;
type Say = (figures: ConvertibleBondClaimFigures) => string;
interface Language {
  readonly method: Say;
  readonly conversion: Record<ConvertibleBondConversion, Say>;
  readonly range: Record<ConvertibleBondRange, Say>;
  readonly teaching: readonly string[];
}

const zh: Language = {
  method: (f) =>
    `每年利息 ${f.coupon}，第 ${f.callYear} 年末底线价值 ${f.floorValueAtCall}；投资者现金流的内含报酬率即税前筹资成本 ${f.preTaxCost}%；税前股权成本 = ${f.equityCost}% ÷（1 − ${f.taxRate}%）= ${f.preTaxEquityCost}%。`,
  conversion: {
    convert: (f) =>
      `第 ${f.callYear} 年末转换价值 ${f.conversionValueAtCall} 高于赎回价格 ${f.callPrice}，投资者选择转换。`,
    redeem: (f) =>
      `第 ${f.callYear} 年末转换价值 ${f.conversionValueAtCall} 不高于赎回价格 ${f.callPrice}，投资者接受赎回。`,
  },
  range: {
    within: (f) =>
      `按本页口径，税前筹资成本 ${f.preTaxCost}% 高于普通债券利率 ${f.straightRate}%、低于税前股权成本 ${f.preTaxEquityCost}%，在可接受区间内。`,
    tooLow: (f) =>
      `按本页口径，税前筹资成本 ${f.preTaxCost}% 不高于普通债券利率 ${f.straightRate}%，投资者不会购买；需提高票面利率或转换比率。`,
    tooHigh: (f) =>
      `按本页口径，税前筹资成本 ${f.preTaxCost}% 不低于税前股权成本 ${f.preTaxEquityCost}%，发行人不会发行；需降低票面利率或转换比率。`,
  },
  teaching: [
    "底线价值是纯债券价值与转换价值中的较大者。",
    "税前筹资成本是使投资者各年现金流现值等于发行价格的折现率。",
    "它高于普通债券利率投资者才会购买，低于税前股权成本发行人才会发行。",
  ],
};

const en: Language = {
  method: (f) =>
    `Coupon ${f.coupon} a year; floor value ${f.floorValueAtCall} at year ${f.callYear}; the investor's IRR, the pre-tax cost, is ${f.preTaxCost}%; pre-tax cost of equity = ${f.equityCost}% ÷ (1 − ${f.taxRate}%) = ${f.preTaxEquityCost}%.`,
  conversion: {
    convert: (f) =>
      `At year ${f.callYear} the conversion value ${f.conversionValueAtCall} is above the call price ${f.callPrice}, so the investor converts.`,
    redeem: (f) =>
      `At year ${f.callYear} the conversion value ${f.conversionValueAtCall} is not above the call price ${f.callPrice}, so the investor takes the call price.`,
  },
  range: {
    within: (f) =>
      `On this page's basis, the pre-tax cost ${f.preTaxCost}% is above the straight-bond rate ${f.straightRate}% and below the pre-tax cost of equity ${f.preTaxEquityCost}%: within the acceptable range.`,
    tooLow: (f) =>
      `On this page's basis, the pre-tax cost ${f.preTaxCost}% is not above the straight-bond rate ${f.straightRate}%, so investors will not buy; raise the coupon or the conversion ratio.`,
    tooHigh: (f) =>
      `On this page's basis, the pre-tax cost ${f.preTaxCost}% is not below the pre-tax cost of equity ${f.preTaxEquityCost}%, so the issuer will not issue; lower the coupon or the conversion ratio.`,
  },
  teaching: [
    "The floor value is the larger of the straight-bond value and the conversion value.",
    "The pre-tax cost is the rate that prices the investor's cash flows at the issue price.",
    "Investors buy only above the straight-bond rate; the issuer issues only below the pre-tax cost of equity.",
  ],
};

const words = { zh, en } as const;

/** The teaching paragraph's three sentences, the same on every surface. */
export const convertibleBondTeaching = (language: ClaimLanguage) => words[language].teaching;

/** The inputs and results `format` groups: amounts and the conversion ratio. */
const GROUPED: ReadonlySet<string> = new Set([
  ...convertibleBondAmountFields,
  "conversionRatio",
  "coupon",
  "conversionValueAtCall",
  "floorValueAtCall",
]);

/**
 * The figures the sentences quote: the inputs normalised (two places, or whole) and the shown
 * results, the amounts and the conversion ratio passed through `format` (the page groups digits).
 */
export function convertibleBondClaimFigures(
  result: ConvertibleBondClaimSource,
  input: ConvertibleBondFinancingInput,
  format: (value: string) => string = (value) => value,
): ConvertibleBondClaimFigures {
  const inputs = convertibleBondFields.map((field): [string, string] => [
    field,
    convertibleBondFieldText(field, input[field]),
  ]);
  const results: [string, string][] = Object.entries({
    coupon: result.coupon,
    conversionValueAtCall: result.conversionValueAtCall,
    floorValueAtCall: result.floorValueAtCall,
    preTaxCost: result.preTaxCost,
    preTaxEquityCost: result.preTaxEquityCost,
  });
  const entries = [...inputs, ...results].map(([key, value]) => [
    key,
    GROUPED.has(key) ? format(value) : value,
  ]);
  return Object.fromEntries(entries) as ConvertibleBondClaimFigures;
}

/** The method sentence, then the conversion claim, then the range claim. */
export function convertibleBondClaimText(
  language: ClaimLanguage,
  claims: ConvertibleBondClaims,
  figures: ConvertibleBondClaimFigures,
): readonly string[] {
  const table = words[language];
  return [
    table.method(figures),
    table.conversion[claims.conversion](figures),
    table.range[claims.range](figures),
  ];
}
