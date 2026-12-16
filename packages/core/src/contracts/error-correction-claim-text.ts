import type {
  ErrorCorrectionClaims,
  ErrorCorrectionEffect,
  ErrorCorrectionMethod,
} from "./error-correction-claims.ts";

// FAMA-67 (D1263, S63 rule 31, D1253 ②): the words for each claim value and the teaching
// paragraph, in Chinese and English. The page, the demo answer and the Copilot instruction take
// their sentences from here, chosen only by `result.claims`, so the three surfaces cannot say
// different things. The one quoted amount is the size of the expense adjustment, without a sign.

export type ClaimLanguage = "zh" | "en";
/** The amount the sentences quote, already formatted for the language. */
export interface ErrorCorrectionClaimFigures {
  /** |D|: how far the correct expense and the recorded expense differ. */
  readonly expenseDifference: string;
}
type Say = (figures: ErrorCorrectionClaimFigures) => string;
interface Language {
  readonly method: Record<ErrorCorrectionMethod, string>;
  readonly effect: Record<ErrorCorrectionEffect, Say>;
  readonly teaching: readonly string[];
}

const zh: Language = {
  method: {
    retrospective_restatement:
      "该前期差错重要，采用追溯重述法：通过以前年度损益调整，调整年初留存收益和比较报表的相关数字。",
    current_period: "该前期差错不重要，不追溯重述，直接计入本期损益，年初留存收益不调整。",
  },
  effect: {
    profit_overstated: (f) =>
      `应确认的费用比原已确认的多 ${f.expenseDifference}，前期利润多计 ${f.expenseDifference}（税前）。`,
    profit_understated: (f) =>
      `原已确认的费用比应确认的多 ${f.expenseDifference}，前期利润少计 ${f.expenseDifference}（税前）。`,
    none: () => "原已确认的费用等于应确认的费用，没有需要更正的金额。",
  },
  teaching: [
    "差错是否重要决定更正方法：重要的前期差错追溯重述，不重要的计入发现当期的损益。",
    "追溯重述时，费用调整额先扣除所得税影响，净影响按法定比例调整年初盈余公积，其余调整年初未分配利润；本期更正时年初留存收益不调整，盈余公积在年末按本年净利润提取，所以这两项为 0。",
    "本页假定该费用可在税前扣除。",
  ],
};

const en: Language = {
  method: {
    retrospective_restatement:
      "The prior-period error is material, so it is restated retrospectively: through the prior-year profit and loss adjustment, opening retained earnings and the comparative figures are restated.",
    current_period:
      "The prior-period error is immaterial, so it is not restated retrospectively: it is corrected in current-period profit or loss, and opening retained earnings are not adjusted.",
  },
  effect: {
    profit_overstated: (f) =>
      `The correct expense exceeds the recorded expense by ${f.expenseDifference}, so the prior period's profit before tax was overstated by ${f.expenseDifference}.`,
    profit_understated: (f) =>
      `The recorded expense exceeds the correct expense by ${f.expenseDifference}, so the prior period's profit before tax was understated by ${f.expenseDifference}.`,
    none: () =>
      "The recorded expense equals the correct expense, so there is no amount to correct.",
  },
  teaching: [
    "Whether the error is material decides the method: a material prior-period error is restated retrospectively, an immaterial one is corrected in the profit or loss of the period it is found.",
    "In a restatement the expense adjustment is first reduced by its income tax effect, and the net effect reduces the opening surplus reserve at the statutory rate and the rest the opening undistributed profit; in a current-period correction opening retained earnings are not adjusted and the surplus reserve is set aside at year end from this year's net profit, so these two figures are 0.",
    "This page assumes the expense is deductible for income tax.",
  ],
};

const words = { zh, en } as const;

/** The teaching paragraph's three sentences, the same on every surface. */
export const errorCorrectionTeaching = (language: ClaimLanguage) => words[language].teaching;

/** The amount the sentences quote: |D| passed through `format` (the page groups digits). */
export function errorCorrectionClaimFigures(
  result: { readonly expenseAdjustment: string },
  format: (value: string) => string = (value) => value,
): ErrorCorrectionClaimFigures {
  return { expenseDifference: format(result.expenseAdjustment.replace(/^-/u, "")) };
}

/** The claim sentences: the method, then the expense difference. */
export function errorCorrectionClaimText(
  language: ClaimLanguage,
  claims: ErrorCorrectionClaims,
  figures: ErrorCorrectionClaimFigures,
): readonly string[] {
  const table = words[language];
  return [table.method[claims.method], table.effect[claims.effect](figures)];
}
