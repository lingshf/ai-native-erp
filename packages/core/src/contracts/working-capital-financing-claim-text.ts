import type { WorkingCapitalFinancingFigures } from "./working-capital-financing-calc.ts";
import type {
  WorkingCapitalFinancingClaims,
  WorkingCapitalFinancingPeakBorrowing,
  WorkingCapitalFinancingStrategy,
} from "./working-capital-financing-claims.ts";
import {
  type WorkingCapitalFinancingField,
  type WorkingCapitalFinancingInput,
  workingCapitalFinancingFields,
  workingCapitalFinancingFieldText,
} from "./working-capital-financing-fields.ts";

// FAMA-91 (D1341, S63 rule 31, D1253 ②): the facts, method and claim sentences and the teaching
// paragraph, in Chinese and English, word for word as the PO's recompute script
// (recompute-fama91.py: FACTS, METHOD, STRATEGY, PEAK, TEACH) counts them. The page, the demo
// answer and the Copilot instruction take their sentences from here, chosen only by
// `result.claims`. Every quoted figure is grouped by `format`, as the page and the answers show it.

export type ClaimLanguage = "zh" | "en";
/** The shown results the sentences quote. */
export type WorkingCapitalFinancingClaimSource = Pick<
  WorkingCapitalFinancingFigures,
  "longTermSources" | "trough" | "peak"
>;
const quotedKeys = [
  "longTermSources",
  "troughRatio",
  "peakRatio",
  "troughIdleFunds",
  "troughTemporaryDebt",
  "peakTemporaryDebt",
] as const;
/** The six inputs and the quoted results, formatted for the language. */
export type WorkingCapitalFinancingClaimFigures = Readonly<
  Record<WorkingCapitalFinancingField | (typeof quotedKeys)[number], string>
>;
type Say = (figures: WorkingCapitalFinancingClaimFigures) => string;
interface Language {
  readonly facts: Say;
  readonly method: Say;
  readonly strategy: Record<WorkingCapitalFinancingStrategy, Say>;
  readonly peakBorrowing: Record<WorkingCapitalFinancingPeakBorrowing, Say>;
  readonly teaching: readonly string[];
}

const zh: Language = {
  facts: (f) =>
    `长期资产 ${f.longTermAssets}，稳定性流动资产 ${f.stableCurrentAssets}，波动性流动资产（高峰）${f.volatileCurrentAssets}；股东权益 ${f.equity}，长期债务 ${f.longTermDebt}，经营性流动负债 ${f.operatingCurrentLiabilities}。`,
  method: (f) =>
    `长期资金来源 ${f.longTermSources}；低谷易变现率 ${f.troughRatio}，高峰易变现率 ${f.peakRatio}。`,
  strategy: {
    matching: () =>
      "低谷易变现率等于 1：长期资金恰好支持长期资产与稳定性流动资产，属于配合型筹资策略。",
    conservative: (f) =>
      `低谷易变现率 ${f.troughRatio} 大于 1：长期资金还支持了部分波动性流动资产，低谷时闲置资金 ${f.troughIdleFunds}，属于保守型筹资策略。`,
    aggressive: (f) =>
      `低谷易变现率 ${f.troughRatio} 小于 1：部分稳定性流动资产靠临时性负债支持，低谷时临时性负债 ${f.troughTemporaryDebt}，属于激进型筹资策略。`,
  },
  peakBorrowing: {
    some: (f) => `高峰时经营性资产超出长期资金的 ${f.peakTemporaryDebt} 靠临时性负债支持。`,
    none: () => "高峰时长期资金仍足以支持全部经营性资产，不需要临时性负债。",
  },
  teaching: [
    "流动资产按需求是否随季节变化分为稳定性流动资产与波动性流动资产，资金来源分为长期资金与临时性负债。",
    "易变现率 =（股东权益 + 长期债务 + 经营性流动负债 − 长期资产）÷ 经营性流动资产。",
    "低谷时易变现率等于 1 为配合型，大于 1 为保守型，小于 1 为激进型。",
  ],
};

const en: Language = {
  facts: (f) =>
    `Long-term assets ${f.longTermAssets}, permanent current assets ${f.stableCurrentAssets}, temporary current assets at the peak ${f.volatileCurrentAssets}; equity ${f.equity}, long-term debt ${f.longTermDebt}, spontaneous current liabilities ${f.operatingCurrentLiabilities}.`,
  method: (f) =>
    `Long-term sources ${f.longTermSources}; the long-term funding ratio is ${f.troughRatio} at the trough and ${f.peakRatio} at the peak.`,
  strategy: {
    matching: () =>
      "The trough ratio is 1: long-term sources exactly fund long-term assets and permanent current assets, a matching strategy.",
    conservative: (f) =>
      `The trough ratio ${f.troughRatio} is above 1: long-term sources also fund part of the temporary current assets, leaving ${f.troughIdleFunds} idle at the trough, a conservative strategy.`,
    aggressive: (f) =>
      `The trough ratio ${f.troughRatio} is below 1: temporary debt funds part of the permanent current assets, with ${f.troughTemporaryDebt} of it at the trough, an aggressive strategy.`,
  },
  peakBorrowing: {
    some: (f) =>
      `At the peak, temporary debt funds the ${f.peakTemporaryDebt} of operating assets beyond long-term sources.`,
    none: () =>
      "Even at the peak, long-term sources fund all operating assets, so no temporary debt is needed.",
  },
  teaching: [
    "Current assets split into permanent and seasonal (temporary) parts; funding splits into long-term sources and temporary debt.",
    "Long-term funding ratio = (equity + long-term debt + spontaneous current liabilities − long-term assets) ÷ operating current assets.",
    "At the trough, a ratio of 1 means a matching strategy, above 1 conservative and below 1 aggressive.",
  ],
};

const words = { zh, en } as const;

/** The teaching paragraph's three sentences, the same on every surface. */
export const workingCapitalFinancingTeaching = (language: ClaimLanguage) =>
  words[language].teaching;

const quoted = (
  result: WorkingCapitalFinancingClaimSource,
): Record<(typeof quotedKeys)[number], string> => {
  const { trough, peak } = result;
  return {
    longTermSources: result.longTermSources,
    troughRatio: trough.ratio,
    peakRatio: peak.ratio,
    troughIdleFunds: trough.idleFunds,
    troughTemporaryDebt: trough.temporaryDebt,
    peakTemporaryDebt: peak.temporaryDebt,
  };
};

/** A decimal with its whole part grouped by commas, as the answers quote it (never negative here). */
export function workingCapitalFinancingGrouped(value: string): string {
  const [whole = "", fraction] = value.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+$)/gu, ",");
  return fraction === undefined ? grouped : `${grouped}.${fraction}`;
}

/** The figures the sentences quote: the inputs to two places and the shown results, grouped. */
export function workingCapitalFinancingClaimFigures(
  result: WorkingCapitalFinancingClaimSource,
  input: WorkingCapitalFinancingInput,
  format: (value: string) => string = workingCapitalFinancingGrouped,
): WorkingCapitalFinancingClaimFigures {
  const inputs = workingCapitalFinancingFields.map((field): [string, string] => [
    field,
    workingCapitalFinancingFieldText(input[field]),
  ]);
  const entries = [...inputs, ...Object.entries(quoted(result))].map(([key, value]) => [
    key,
    format(value),
  ]);
  return Object.fromEntries(entries) as WorkingCapitalFinancingClaimFigures;
}

/** The facts sentence: the six inputs as the answers open with them. */
export const workingCapitalFinancingFactsText = (
  language: ClaimLanguage,
  figures: WorkingCapitalFinancingClaimFigures,
) => words[language].facts(figures);

/** The method sentence: long-term sources and both ratios (the page's tables already show them). */
export const workingCapitalFinancingMethodText = (
  language: ClaimLanguage,
  figures: WorkingCapitalFinancingClaimFigures,
) => words[language].method(figures);

/** The strategy and peakBorrowing claims, as the page lists them. */
export function workingCapitalFinancingClaimText(
  language: ClaimLanguage,
  claims: WorkingCapitalFinancingClaims,
  figures: WorkingCapitalFinancingClaimFigures,
): readonly string[] {
  const table = words[language];
  return [
    table.strategy[claims.strategy](figures),
    table.peakBorrowing[claims.peakBorrowing](figures),
  ];
}
