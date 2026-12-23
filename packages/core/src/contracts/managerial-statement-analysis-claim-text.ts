import type { ManagerialStatementAnalysisFigures } from "./managerial-statement-analysis-calc.ts";
import type {
  ManagerialStatementAnalysisClaims,
  ManagerialStatementAnalysisMainDriver,
  ManagerialStatementAnalysisSpread,
} from "./managerial-statement-analysis-claims.ts";
import {
  type ManagerialStatementAnalysisField,
  type ManagerialStatementAnalysisInput,
  managerialStatementAnalysisFields,
  managerialStatementAnalysisFieldText,
} from "./managerial-statement-analysis-fields.ts";

// FAMA-89 (D1337 ⑤, S63 rule 31, D1253 ②): the method, substitution and claim sentences and the
// teaching paragraph, in Chinese and English, word for word as the PO's recompute script
// (recompute-fama89.py: METHOD, FACTOR, SPREAD, DRIVER, TEACH) counts them. The page, the demo
// answer and the Copilot instruction take their sentences from here, chosen only by
// `result.claims`. Every quoted figure is grouped by `format`, with an ASCII "-" (D1334).

export type ClaimLanguage = "zh" | "en";
/** The shown results the sentences quote. */
export type ManagerialStatementAnalysisClaimSource = Pick<
  ManagerialStatementAnalysisFigures,
  "prior" | "current" | "effects"
>;
const quotedKeys = [
  "priorReturnOnNetOperatingAssets",
  "priorInterestRate",
  "priorLeverage",
  "priorReturnOnEquity",
  "currentReturnOnNetOperatingAssets",
  "currentInterestRate",
  "currentLeverage",
  "currentReturnOnEquity",
  "currentSpread",
  "operatingEffect",
  "interestRateEffect",
  "leverageEffect",
  "totalEffect",
] as const;
/** The ten inputs and the quoted results, formatted for the language, no "%". */
export type ManagerialStatementAnalysisClaimFigures = Readonly<
  Record<ManagerialStatementAnalysisField | (typeof quotedKeys)[number], string>
>;
type Say = (figures: ManagerialStatementAnalysisClaimFigures) => string;
interface Language {
  readonly method: Say;
  readonly factor: Say;
  readonly spread: Record<ManagerialStatementAnalysisSpread, Say>;
  readonly mainDriver: Record<ManagerialStatementAnalysisMainDriver, Say>;
  readonly teaching: readonly string[];
}

const zh: Language = {
  method: (f) =>
    `上年净经营资产净利率 ${f.priorReturnOnNetOperatingAssets}%、税后利息率 ${f.priorInterestRate}%、净财务杠杆 ${f.priorLeverage}，权益净利率 ${f.priorReturnOnEquity}%；本年依次为 ${f.currentReturnOnNetOperatingAssets}%、${f.currentInterestRate}%、${f.currentLeverage}、${f.currentReturnOnEquity}%；权益净利率变动 ${f.totalEffect} 个百分点。`,
  factor: (f) =>
    `连环替代法依次替换净经营资产净利率、税后利息率、净财务杠杆，影响分别为 ${f.operatingEffect}、${f.interestRateEffect}、${f.leverageEffect} 个百分点。`,
  spread: {
    positive: (f) =>
      `本年经营差异率 ${f.currentSpread}% 为正：净经营资产净利率高于税后利息率，借款提高了权益净利率。`,
    negative: (f) =>
      `本年经营差异率 ${f.currentSpread}% 为负：净经营资产净利率低于税后利息率，借款降低了权益净利率。`,
    zero: () => "本年经营差异率为 0：净经营资产净利率等于税后利息率，借款不改变权益净利率。",
  },
  mainDriver: {
    operating: (f) =>
      `三项影响中净经营资产净利率变动的影响（${f.operatingEffect} 个百分点）绝对值最大，权益净利率的变动主要来自经营。`,
    interestRate: (f) =>
      `三项影响中税后利息率变动的影响（${f.interestRateEffect} 个百分点）绝对值最大，权益净利率的变动主要来自借款成本。`,
    leverage: (f) =>
      `三项影响中净财务杠杆变动的影响（${f.leverageEffect} 个百分点）绝对值最大，权益净利率的变动主要来自借款比重。`,
    tie: () => "三项影响中有两项或三项的绝对值相同且最大，没有单一的主要因素。",
  },
  teaching: [
    "管理用财务报表把资产、负债分为经营与金融两类，净经营资产 = 净负债 + 股东权益。",
    "权益净利率 = 净经营资产净利率 + 经营差异率 × 净财务杠杆，经营差异率为正时借款提高权益净利率。",
    "连环替代法按固定顺序逐项替换，各项影响之和等于权益净利率的变动。",
  ],
};

const en: Language = {
  method: (f) =>
    `Prior year: RNOA ${f.priorReturnOnNetOperatingAssets}%, after-tax interest rate ${f.priorInterestRate}%, leverage ${f.priorLeverage}, ROE ${f.priorReturnOnEquity}%; this year: ${f.currentReturnOnNetOperatingAssets}%, ${f.currentInterestRate}%, ${f.currentLeverage}, ${f.currentReturnOnEquity}%; change ${f.totalEffect} points.`,
  factor: (f) =>
    `Chain substitution (RNOA, then the interest rate, then leverage) gives effects of ${f.operatingEffect}, ${f.interestRateEffect} and ${f.leverageEffect} points.`,
  spread: {
    positive: (f) =>
      `This year's operating spread (${f.currentSpread}%) is positive: RNOA exceeds the after-tax interest rate, so debt raises ROE.`,
    negative: (f) =>
      `This year's operating spread (${f.currentSpread}%) is negative: RNOA is below the after-tax interest rate, so debt lowers ROE.`,
    zero: () =>
      "This year's operating spread is 0: RNOA equals the after-tax interest rate, so debt leaves ROE unchanged.",
  },
  mainDriver: {
    operating: (f) =>
      `The RNOA change has the largest effect (${f.operatingEffect} points): ROE moved mainly with operations.`,
    interestRate: (f) =>
      `The interest-rate change has the largest effect (${f.interestRateEffect} points): ROE moved mainly with the cost of debt.`,
    leverage: (f) =>
      `The leverage change has the largest effect (${f.leverageEffect} points): ROE moved mainly with the share of debt.`,
    tie: () => "Two or three effects share the largest size, so no single factor leads.",
  },
  teaching: [
    "Managerial statements split items into operating and financial ones: NOA = net debt + equity.",
    "ROE = RNOA + operating spread × leverage; with a positive spread, debt raises ROE.",
    "Chain substitution swaps one factor at a time; the effects sum to the change in ROE.",
  ],
};

const words = { zh, en } as const;

/** The teaching paragraph's three sentences, the same on every surface. */
export const managerialStatementAnalysisTeaching = (language: ClaimLanguage) =>
  words[language].teaching;

/** A decimal with its whole part grouped by commas and an ASCII "-", as the answers quote it. */
export function managerialStatementAnalysisGrouped(value: string): string {
  const negative = value.startsWith("-");
  const [whole = "0", fraction] = value.slice(negative ? 1 : 0).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+$)/gu, ",");
  return `${negative ? "-" : ""}${grouped}${fraction === undefined ? "" : `.${fraction}`}`;
}

/** The figures the sentences quote: the inputs to two places and the shown results, grouped. */
export function managerialStatementAnalysisClaimFigures(
  result: ManagerialStatementAnalysisClaimSource,
  input: ManagerialStatementAnalysisInput,
  format: (value: string) => string = managerialStatementAnalysisGrouped,
): ManagerialStatementAnalysisClaimFigures {
  const { prior, current, effects } = result;
  const quoted: Record<(typeof quotedKeys)[number], string> = {
    priorReturnOnNetOperatingAssets: prior.returnOnNetOperatingAssets,
    priorInterestRate: prior.interestRate,
    priorLeverage: prior.leverage,
    priorReturnOnEquity: prior.returnOnEquity,
    currentReturnOnNetOperatingAssets: current.returnOnNetOperatingAssets,
    currentInterestRate: current.interestRate,
    currentLeverage: current.leverage,
    currentReturnOnEquity: current.returnOnEquity,
    currentSpread: current.spread,
    operatingEffect: effects.operating,
    interestRateEffect: effects.interestRate,
    leverageEffect: effects.leverage,
    totalEffect: effects.total,
  };
  const inputs = managerialStatementAnalysisFields.map((field): [string, string] => [
    field,
    managerialStatementAnalysisFieldText(input[field]),
  ]);
  const entries = [...inputs, ...Object.entries(quoted)].map(([key, value]) => [
    key,
    format(value),
  ]);
  return Object.fromEntries(entries) as ManagerialStatementAnalysisClaimFigures;
}

/** The method sentence: both years' RNOA, interest rate, leverage and ROE, and the change. */
export const managerialStatementAnalysisMethodText = (
  language: ClaimLanguage,
  figures: ManagerialStatementAnalysisClaimFigures,
) => words[language].method(figures);

/** The substitution sentence, then the spread and mainDriver claims, as the page lists them. */
export function managerialStatementAnalysisClaimText(
  language: ClaimLanguage,
  claims: ManagerialStatementAnalysisClaims,
  figures: ManagerialStatementAnalysisClaimFigures,
): readonly string[] {
  const table = words[language];
  return [
    table.factor(figures),
    table.spread[claims.spread](figures),
    table.mainDriver[claims.mainDriver](figures),
  ];
}
