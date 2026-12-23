import type {
  EquityMethodTransitionClaims,
  EquityMethodTransitionDisposal,
  EquityMethodTransitionInitialDifference,
} from "./equity-method-transition-claims.ts";

// FAMA-86 (D1331 ⑤, S63 rule 31, D1253 ②): the words for each claim value and the teaching
// paragraph, in Chinese and English, word for word as the PO's recompute script
// (recompute-fama86.py, INITIAL, DISPOSAL and TEACHING) counts them. The page, the demo answer and
// the Copilot instruction take their sentences from here, chosen only by `result.claims`. The
// difference and the disposal gain are quoted without sign, the words carrying the direction;
// investment income keeps its sign.

export type ClaimLanguage = "zh" | "en";
/** The figures the sentences quote, already formatted for the language. */
export interface EquityMethodTransitionClaimFigures {
  readonly remainingCost: string;
  readonly retainedFairShare: string;
  /** |RC − RS|. */
  readonly difference: string;
  readonly disposalProceeds: string;
  readonly disposedCarryingAmount: string;
  /** |G|. */
  readonly disposal: string;
  /** IY, signed. */
  readonly investmentIncome: string;
}
type Figures = EquityMethodTransitionClaimFigures;
interface Language {
  readonly initialDifference: Record<
    EquityMethodTransitionInitialDifference,
    (f: Figures) => string
  >;
  readonly disposal: Record<EquityMethodTransitionDisposal, (f: Figures) => string>;
  readonly teaching: readonly string[];
}

const ZH_SHARE = "按剩余比例享有的取得日可辨认净资产公允价值份额";
const zh: Language = {
  initialDifference: {
    goodwill: (f) =>
      `剩余投资成本 ${f.remainingCost} 高于${ZH_SHARE} ${f.retainedFairShare}，差额 ${f.difference} 为商誉，不调整投资成本。`,
    bargain: (f) =>
      `剩余投资成本 ${f.remainingCost} 低于${ZH_SHARE} ${f.retainedFairShare}，差额 ${f.difference} 调增投资成本并计入留存收益。`,
    none: (f) => `剩余投资成本 ${f.remainingCost} 等于${ZH_SHARE}，不调整投资成本。`,
  },
  disposal: {
    gain: (f) =>
      `处置价款 ${f.disposalProceeds} 高于处置部分的账面价值 ${f.disposedCarryingAmount}，处置收益 ${f.disposal}；本年投资收益合计 ${f.investmentIncome}。`,
    loss: (f) =>
      `处置价款 ${f.disposalProceeds} 低于处置部分的账面价值 ${f.disposedCarryingAmount}，处置损失 ${f.disposal}；本年投资收益合计 ${f.investmentIncome}。`,
    none: (f) =>
      `处置价款 ${f.disposalProceeds} 等于处置部分的账面价值，没有处置损益；本年投资收益合计 ${f.investmentIncome}。`,
  },
  teaching: [
    "因处置部分股权丧失控制、但仍有重大影响或共同控制时，剩余股权由成本法改按权益法核算。",
    "剩余投资成本小于按剩余比例享有的取得日可辨认净资产公允价值份额的，差额调增投资成本并计入留存收益。",
    "取得日至处置日被投资单位的净损益、现金股利与其他综合收益按剩余比例追溯调整：以前年度的计入留存收益，本年的计入投资收益，其他综合收益计入其他综合收益。",
  ],
};

const en: Language = {
  initialDifference: {
    goodwill: (f) =>
      `Remaining cost ${f.remainingCost} is above its ${f.retainedFairShare} share of fair net assets: ${f.difference} goodwill, no adjustment.`,
    bargain: (f) =>
      `Remaining cost ${f.remainingCost} is below its ${f.retainedFairShare} share of fair net assets: ${f.difference} added to cost and retained earnings.`,
    none: (f) =>
      `Remaining cost ${f.remainingCost} equals its share of fair net assets: no adjustment.`,
  },
  disposal: {
    gain: (f) =>
      `Proceeds ${f.disposalProceeds} exceed the ${f.disposedCarryingAmount} carrying amount sold: a ${f.disposal} gain; investment income ${f.investmentIncome}.`,
    loss: (f) =>
      `Proceeds ${f.disposalProceeds} are below the ${f.disposedCarryingAmount} carrying amount sold: a ${f.disposal} loss; investment income ${f.investmentIncome}.`,
    none: (f) =>
      `Proceeds ${f.disposalProceeds} equal the carrying amount sold: no gain or loss; investment income ${f.investmentIncome}.`,
  },
  teaching: [
    "Selling part of a subsidiary but keeping significant influence moves the rest to the equity method.",
    "A retained cost below its share of the acquisition-date fair value is topped up through retained earnings.",
    "Profit, dividends and OCI since acquisition follow at the retained percentage: earlier years to retained earnings, this year to investment income.",
  ],
};

const words = { zh, en } as const;

/** The teaching paragraph's three sentences, the same on every surface. */
export const equityMethodTransitionTeaching = (language: ClaimLanguage) => words[language].teaching;

/** The shown result and the proceeds typed: the figures the sentences read, signed. */
export interface EquityMethodTransitionClaimSource {
  readonly remainingCost: string;
  readonly retainedFairShare: string;
  readonly costLessShare: string;
  readonly disposalProceeds: string;
  readonly disposedCarryingAmount: string;
  readonly disposalGain: string;
  readonly investmentIncome: string;
}

const unsigned = (value: string) => value.replace(/^-/u, "");

/**
 * The figures the sentences quote: each decimal passed through `format` (the page groups digits
 * and writes a minus as U+2212), the difference and the disposal gain without their signs.
 */
export function equityMethodTransitionClaimFigures(
  source: EquityMethodTransitionClaimSource,
  format: (value: string) => string = (value) => value,
): EquityMethodTransitionClaimFigures {
  return {
    remainingCost: format(source.remainingCost),
    retainedFairShare: format(source.retainedFairShare),
    difference: format(unsigned(source.costLessShare)),
    disposalProceeds: format(source.disposalProceeds),
    disposedCarryingAmount: format(source.disposedCarryingAmount),
    disposal: format(unsigned(source.disposalGain)),
    investmentIncome: format(source.investmentIncome),
  };
}

/** The two claim sentences, the initial difference first, then the disposal. */
export function equityMethodTransitionClaimText(
  language: ClaimLanguage,
  claims: EquityMethodTransitionClaims,
  figures: EquityMethodTransitionClaimFigures,
): readonly [string, string] {
  const say = words[language];
  return [
    say.initialDifference[claims.initialDifference](figures),
    say.disposal[claims.disposal](figures),
  ];
}
