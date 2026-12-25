import type { SignificantFinancingFigures } from "./significant-financing-calc.ts";
import type {
  SignificantFinancingClaims,
  SignificantFinancingExpedient,
  SignificantFinancingPrice,
} from "./significant-financing-claims.ts";
import {
  type SignificantFinancingInput,
  type SignificantFinancingNumberField,
  type SignificantFinancingTiming,
  significantFinancingFieldText,
  significantFinancingNumberFields,
} from "./significant-financing-fields.ts";

// FAMA-98 (D1364, S63 rule 31, D1253 ②): the facts, method, claim and closing sentences and the
// teaching paragraph, in Chinese and English, word for word as the PO's recompute script
// (recompute-fama98.py: FACTS, METHOD, EXPEDIENT_TEXT, PRICE_TEXT, CLOSE, TEACH) counts them.
// The page, the demo answer and the Copilot instruction take their sentences from here, chosen
// only by the timing and `result.claims`. Every figure is passed through the caller's `format`.

export type ClaimLanguage = "zh" | "en";

/** The shown results the sentences quote: table 1, and table 2's first and last years. */
export interface SignificantFinancingClaimSource {
  readonly transactionPrice: string;
  readonly financingComponent: string;
  /** Table 2's first and last years; null under the expedient, when there is no table 2. */
  readonly firstYearInterest: string | null;
  readonly firstYearClosing: string | null;
  readonly lastYearInterest: string | null;
  readonly lastYearClosing: string | null;
}
type QuotedKey = keyof SignificantFinancingClaimSource;
const quotedKeys: readonly QuotedKey[] = [
  "transactionPrice",
  "financingComponent",
  "firstYearInterest",
  "firstYearClosing",
  "lastYearInterest",
  "lastYearClosing",
];
/** The three numbers as the page echoes them and the quoted results, formatted for the language. */
export type SignificantFinancingClaimFigures = Readonly<
  Record<SignificantFinancingNumberField | QuotedKey, string> & {
    timing: SignificantFinancingTiming;
  }
>;
type Figures = SignificantFinancingClaimFigures;
type ByTiming = Record<SignificantFinancingTiming, (f: Figures) => string>;
interface Language {
  readonly facts: ByTiming;
  readonly method: ByTiming;
  readonly expedient: Record<SignificantFinancingExpedient, (f: Figures) => string>;
  readonly price: Record<SignificantFinancingPrice, (f: Figures) => string>;
  readonly close: (f: Figures) => string;
  readonly teaching: readonly string[];
}

const zh: Language = {
  facts: {
    deferred: (f) =>
      `延期收款（先转让商品，后一次收款）：合同对价 ${f.consideration}，间隔 ${f.years} 年，年折现率 ${f.discountRate}%。`,
    advance: (f) =>
      `预收款（先一次收款，后转让商品）：合同对价 ${f.consideration}，间隔 ${f.years} 年，年折现率 ${f.discountRate}%。`,
  },
  method: {
    deferred: (f) =>
      `第 1 年利息收入 ${f.firstYearInterest}，期末摊余成本 ${f.firstYearClosing}；第 ${f.years} 年利息收入 ${f.lastYearInterest}，期末摊余成本 ${f.lastYearClosing}。`,
    advance: (f) =>
      `第 1 年利息费用 ${f.firstYearInterest}，期末合同负债 ${f.firstYearClosing}；第 ${f.years} 年利息费用 ${f.lastYearInterest}，期末合同负债 ${f.lastYearClosing}。`,
  },
  expedient: {
    applied: (f) =>
      `间隔 ${f.years} 年，不超过一年：采用简化处理，不考虑重大融资成分，交易价格即合同对价，不列逐年明细。`,
    notApplied: (f) =>
      `间隔 ${f.years} 年，超过一年：按年折现率 ${f.discountRate}% 计算重大融资成分，逐年按实际利率法确认利息。`,
  },
  price: {
    below: (f) =>
      `交易价格 ${f.transactionPrice} 是合同对价 ${f.consideration} 按 ${f.discountRate}% 折现 ${f.years} 年的现值，低于合同对价：差额 ${f.financingComponent} 为未实现融资收益，在 ${f.years} 年内按实际利率法确认为利息收入。`,
    equal: (f) =>
      `交易价格 ${f.transactionPrice} 等于合同对价 ${f.consideration}：不确认融资成分。`,
    above: (f) =>
      `交易价格 ${f.transactionPrice} 是合同对价 ${f.consideration} 按 ${f.discountRate}% 计息 ${f.years} 年后的金额，高于合同对价：差额 ${f.financingComponent} 在 ${f.years} 年内按实际利率法确认为利息费用，计入合同负债。`,
  },
  close: (f) => `收入按交易价格 ${f.transactionPrice} 确认；融资成分 ${f.financingComponent}。`,
  teaching: [
    "合同中存在重大融资成分的，按假定客户在取得商品控制权时即以现金支付的应付金额（现销价格）确定交易价格。",
    "交易价格与合同对价之间的差额，在合同期间内采用实际利率法摊销，确认为利息收入或利息费用。",
    "合同开始日预计客户付款与商品转让的间隔不超过一年的，可以不考虑合同中存在的重大融资成分。",
  ],
};

const en: Language = {
  facts: {
    deferred: (f) =>
      `Deferred payment (goods first, paid later): consideration ${f.consideration}, interval (years) ${f.years}, rate ${f.discountRate}% a year.`,
    advance: (f) =>
      `Advance payment (paid first, goods later): consideration ${f.consideration}, interval (years) ${f.years}, rate ${f.discountRate}% a year.`,
  },
  method: {
    deferred: (f) =>
      `Year 1: interest income ${f.firstYearInterest}, amortised cost ${f.firstYearClosing}; year ${f.years}: interest income ${f.lastYearInterest}, amortised cost ${f.lastYearClosing}.`,
    advance: (f) =>
      `Year 1: interest expense ${f.firstYearInterest}, contract liability ${f.firstYearClosing}; year ${f.years}: interest expense ${f.lastYearInterest}, contract liability ${f.lastYearClosing}.`,
  },
  expedient: {
    applied: (f) =>
      `An interval of ${f.years} year is a year or less: the financing component is ignored and the price is the consideration.`,
    notApplied: (f) =>
      `An interval of ${f.years} years is over a year: the financing component is measured at ${f.discountRate}% by the effective interest method.`,
  },
  price: {
    below: (f) =>
      `The price ${f.transactionPrice} is ${f.consideration} discounted at ${f.discountRate}% for ${f.years} years, below the consideration: the difference ${f.financingComponent} is interest income over the ${f.years} years.`,
    equal: (f) =>
      `The price ${f.transactionPrice} equals the consideration ${f.consideration}: no financing component is recognised.`,
    above: (f) =>
      `The price ${f.transactionPrice} is ${f.consideration} grown at ${f.discountRate}% for ${f.years} years, above the consideration: the difference ${f.financingComponent} is interest expense over the ${f.years} years, added to the contract liability.`,
  },
  close: (f) =>
    `Revenue is recognised at the price ${f.transactionPrice}; the financing component is ${f.financingComponent}.`,
  teaching: [
    "With a significant financing component, the price is the cash selling price when control of the goods passes.",
    "The difference between the price and the consideration is spread over the contract by the effective interest method as interest income or expense.",
    "If payment and transfer are expected to be a year or less apart, the financing component may be ignored.",
  ],
};

const words = { zh, en } as const;

/** The teaching paragraph's three sentences, the same on every surface. */
export const significantFinancingTeaching = (language: ClaimLanguage) => words[language].teaching;

/** The facts sentence: the four inputs as the answers give them after the opening. */
export const significantFinancingFactsText = (language: ClaimLanguage, figures: Figures) =>
  words[language].facts[figures.timing](figures);

/** The method sentence, only without the expedient: table 2's first and last years. */
export const significantFinancingMethodText = (language: ClaimLanguage, figures: Figures) =>
  words[language].method[figures.timing](figures);

/** The answers' last sentence: revenue at the price, and the financing component. */
export const significantFinancingCloseText = (language: ClaimLanguage, figures: Figures) =>
  words[language].close(figures);

/** The quoted results of a calculation: table 1, and table 2's first and last years or null. */
export function significantFinancingClaimSource(
  figures: SignificantFinancingFigures,
): SignificantFinancingClaimSource {
  const { transactionPrice, financingComponent, schedule } = figures;
  const first = schedule.at(0);
  const last = schedule.at(-1);
  return {
    transactionPrice,
    financingComponent,
    firstYearInterest: first?.interest ?? null,
    firstYearClosing: first?.closing ?? null,
    lastYearInterest: last?.interest ?? null,
    lastYearClosing: last?.closing ?? null,
  };
}

/** The typed inputs as the page echoes them and the shown results, each passed through `format`. */
export function significantFinancingClaimFigures(
  source: SignificantFinancingClaimSource,
  input: SignificantFinancingInput,
  format: (value: string) => string = (value) => value,
): SignificantFinancingClaimFigures {
  const inputs = significantFinancingNumberFields.map((field) => [
    field,
    format(significantFinancingFieldText(field, input[field])),
  ]);
  // Under the expedient there is no schedule: the year figures stay empty and are never quoted.
  const results = quotedKeys.map((key) => {
    const value = source[key];
    return [key, value === null ? "" : format(value)];
  });
  return { ...Object.fromEntries([...inputs, ...results]), timing: input.timing } as Figures;
}

/** The two claim sentences: the expedient, then the price against the consideration. */
export function significantFinancingClaimText(
  language: ClaimLanguage,
  claims: SignificantFinancingClaims,
  figures: SignificantFinancingClaimFigures,
): readonly [string, string] {
  const say = words[language];
  return [say.expedient[claims.expedient](figures), say.price[claims.price](figures)];
}

/** What follows the facts: the method (only without the expedient), both claims, the close. */
export function significantFinancingClaimSentences(
  language: ClaimLanguage,
  claims: SignificantFinancingClaims,
  figures: SignificantFinancingClaimFigures,
): string[] {
  const method =
    claims.expedient === "notApplied" ? [significantFinancingMethodText(language, figures)] : [];
  return [
    ...method,
    ...significantFinancingClaimText(language, claims, figures),
    significantFinancingCloseText(language, figures),
  ];
}
