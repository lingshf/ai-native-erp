import type {
  AccountingPolicyChangeClaims,
  AccountingPolicyChangeCumulative,
  AccountingPolicyChangeCurrent,
  AccountingPolicyChangeMethod,
} from "./accounting-policy-change-claims.ts";

// FAMA-69 (D1271 ④, S63 rule 31, D1253 ②): the words for each claim value and the teaching
// paragraph, in Chinese and English. The page, the demo answer and the Copilot instruction take
// their sentences from here, chosen only by `result.claims`, so the three surfaces cannot say
// different things. Every quoted amount is a size without a sign: the words carry the direction.

export type ClaimLanguage = "zh" | "en";
/** The amounts the sentences quote, already formatted for the language. */
export interface AccountingPolicyChangeClaimFigures {
  /** |C|, |R| and |U|; empty when the cumulative effect is not computed. */
  readonly cumulativeEffect: string;
  readonly surplusReserve: string;
  readonly retainedEarnings: string;
  /** |A2|, |T2| and |N2|. */
  readonly currentDifference: string;
  readonly currentTax: string;
  readonly currentNetProfit: string;
}
type Say = (figures: AccountingPolicyChangeClaimFigures) => string;
interface Language {
  readonly method: Record<AccountingPolicyChangeMethod, string>;
  readonly cumulative: Record<AccountingPolicyChangeCumulative, Say>;
  readonly current: Record<AccountingPolicyChangeCurrent, Say>;
  readonly teaching: readonly string[];
}

const zh: Language = {
  method: {
    retrospective_application:
      "累积影响数能切实可行地确定，采用追溯调整法：调整本年年初留存收益和比较报表相关数字。",
    prospective_application:
      "累积影响数不能切实可行地确定，采用未来适用法：不计算累积影响数，年初留存收益不调整。",
  },
  cumulative: {
    increase: (f) =>
      `累积影响数（税后）为 ${f.cumulativeEffect}，本年年初留存收益调增，其中盈余公积 ${f.surplusReserve}、未分配利润 ${f.retainedEarnings}。`,
    decrease: (f) =>
      `累积影响数（税后）为减少 ${f.cumulativeEffect}，本年年初留存收益调减，其中盈余公积 ${f.surplusReserve}、未分配利润 ${f.retainedEarnings}。`,
    none: () => "累积影响数为 0.00，年初留存收益不调整。",
    not_determined: () => "以前各年的差异不追溯。",
  },
  current: {
    increase: (f) =>
      `本年税前利润增加 ${f.currentDifference}，所得税费用增加 ${f.currentTax}，净利润增加 ${f.currentNetProfit}。`,
    decrease: (f) =>
      `本年税前利润减少 ${f.currentDifference}，所得税费用减少 ${f.currentTax}，净利润减少 ${f.currentNetProfit}。`,
    none: () => "本年净利润不受影响。",
  },
  teaching: [
    "累积影响数能切实可行地确定时采用追溯调整法，否则采用未来适用法。",
    "累积影响数是以前各年税前利润差异的税后合计，调整本年年初留存收益，分为盈余公积与未分配利润。",
    "本页只给所得税影响净额，假定差异全部计入损益。",
  ],
};

const en: Language = {
  method: {
    retrospective_application:
      "The cumulative effect is practicable, so the change is applied retrospectively: opening retained earnings and comparatives are adjusted.",
    prospective_application:
      "The cumulative effect is impracticable, so the change is applied prospectively: no cumulative effect is computed and opening retained earnings are not adjusted.",
  },
  cumulative: {
    increase: (f) =>
      `The cumulative effect after tax is ${f.cumulativeEffect}, raising opening retained earnings: surplus reserve ${f.surplusReserve}, undistributed profit ${f.retainedEarnings}.`,
    decrease: (f) =>
      `The cumulative effect after tax is a reduction of ${f.cumulativeEffect}, lowering opening retained earnings: surplus reserve ${f.surplusReserve}, undistributed profit ${f.retainedEarnings}.`,
    none: () => "The cumulative effect is 0.00; opening retained earnings are not adjusted.",
    not_determined: () => "Earlier years' differences are not carried back.",
  },
  current: {
    increase: (f) =>
      `This year profit before tax rises by ${f.currentDifference}, tax expense by ${f.currentTax} and net profit by ${f.currentNetProfit}.`,
    decrease: (f) =>
      `This year profit before tax falls by ${f.currentDifference}, tax expense by ${f.currentTax} and net profit by ${f.currentNetProfit}.`,
    none: () => "This year's net profit is unaffected.",
  },
  teaching: [
    "Retrospective if the cumulative effect is practicable, otherwise prospective.",
    "The cumulative effect, earlier years' after-tax differences, adjusts opening retained earnings (surplus reserve and undistributed profit).",
    "Net tax effect only; all differences go through profit or loss.",
  ],
};

const words = { zh, en } as const;

/** The teaching paragraph's three sentences, the same on every surface. */
export const accountingPolicyChangeTeaching = (language: ClaimLanguage) =>
  words[language].teaching;

/** The figures the sentences read; A2 is the input echoed to two places. */
export interface AccountingPolicyChangeQuoted {
  readonly cumulativeEffect: string | null;
  readonly surplusReserveAdjustment: string;
  readonly retainedEarningsAdjustment: string;
  readonly currentDifference: string;
  readonly currentTaxEffect: string;
  readonly currentNetProfitEffect: string;
}

/** The amounts the sentences quote: each size passed through `format` (the page groups digits). */
export function accountingPolicyChangeClaimFigures(
  quoted: AccountingPolicyChangeQuoted,
  format: (value: string) => string = (value) => value,
): AccountingPolicyChangeClaimFigures {
  const size = (value: string | null) => (value === null ? "" : format(value.replace(/^-/u, "")));
  return {
    cumulativeEffect: size(quoted.cumulativeEffect),
    surplusReserve: size(quoted.surplusReserveAdjustment),
    retainedEarnings: size(quoted.retainedEarningsAdjustment),
    currentDifference: size(quoted.currentDifference),
    currentTax: size(quoted.currentTaxEffect),
    currentNetProfit: size(quoted.currentNetProfitEffect),
  };
}

/** The claim sentences: the method, then the cumulative effect, then this year's effect. */
export function accountingPolicyChangeClaimText(
  language: ClaimLanguage,
  claims: AccountingPolicyChangeClaims,
  figures: AccountingPolicyChangeClaimFigures,
): readonly string[] {
  const table = words[language];
  return [
    table.method[claims.method],
    table.cumulative[claims.cumulative](figures),
    table.current[claims.current](figures),
  ];
}
