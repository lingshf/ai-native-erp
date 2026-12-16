import type {
  SubsequentEventsClaims,
  SubsequentEventsClassification,
  SubsequentEventsEffect,
} from "./subsequent-events-claims.ts";

// FAMA-66 (D1261 ④, S63 rule 31, D1253 ②): the words for each claim value and the teaching
// paragraph, in Chinese and English. The page, the demo answer and the Copilot instruction take
// their sentences from here, chosen only by `result.claims`, so the three surfaces cannot say
// different things. The one quoted amount is the size of the loss change, without a sign.

export type ClaimLanguage = "zh" | "en";
/** The amount the sentences quote, already formatted for the language. */
export interface SubsequentEventsClaimFigures {
  /** |D|: how much the reporting year's loss changes. */
  readonly lossChange: string;
}
type Say = (figures: SubsequentEventsClaimFigures) => string;
interface Language {
  readonly classification: Record<SubsequentEventsClassification, string>;
  /** `none` is said only for an adjusting event; a non-adjusting one has no second sentence. */
  readonly effect: Record<SubsequentEventsEffect, Say>;
  readonly teaching: readonly string[];
}

const zh: Language = {
  classification: {
    adjusting: "资产负债表日已存在该状况，属于调整事项，调整报告年度报表。",
    non_adjusting: "资产负债表日不存在该状况，属于非调整事项，不调整报告年度报表，只在附注中披露。",
  },
  effect: {
    loss_increase: (f) => `判决额高于已确认的预计负债，报告年度损失调增 ${f.lossChange}。`,
    loss_decrease: (f) => `判决额低于已确认的预计负债，报告年度损失调减 ${f.lossChange}。`,
    none: () => "判决额等于已确认的预计负债，报告年度损益不调整。",
  },
  teaching: [
    "判断调整与否，看资产负债表日是否已存在该状况，而不是看事项何时发生。",
    "调整事项的损益通过以前年度损益调整，扣除所得税影响后结转利润分配，先调整盈余公积，其余调整未分配利润。",
    "本页假定判决在报告年度所得税汇算清缴之前，赔偿可在报告年度税前扣除。",
  ],
};

const en: Language = {
  classification: {
    adjusting:
      "The condition existed at the reporting date, so this is an adjusting event and the reporting year's statements are adjusted.",
    non_adjusting:
      "The condition did not exist at the reporting date, so this is a non-adjusting event: the reporting year's statements are not adjusted, only disclosed in the notes.",
  },
  effect: {
    loss_increase: (f) =>
      `The settlement exceeds the provision, so the reporting year's loss increases by ${f.lossChange}.`,
    loss_decrease: (f) =>
      `The settlement is below the provision, so the reporting year's loss decreases by ${f.lossChange}.`,
    none: () =>
      "The settlement equals the provision, so the reporting year's profit is not adjusted.",
  },
  teaching: [
    "Whether to adjust depends on whether the condition existed at the reporting date, not on when the event happened.",
    "An adjusting event's profit or loss goes through the prior-year profit and loss adjustment and, after its income tax effect, is carried to profit distribution: the surplus reserve first, the rest to retained earnings.",
    "This page assumes the judgment comes before the reporting year's annual income tax filing, so the settlement is deductible in the reporting year.",
  ],
};

const words = { zh, en } as const;

/** The teaching paragraph's three sentences, the same on every surface. */
export const subsequentEventsTeaching = (language: ClaimLanguage) => words[language].teaching;

/** The amount the sentences quote: |D| passed through `format` (the page groups digits). */
export function subsequentEventsClaimFigures(
  result: { readonly lossAdjustment: string },
  format: (value: string) => string = (value) => value,
): SubsequentEventsClaimFigures {
  return { lossChange: format(result.lossAdjustment.replace(/^-/u, "")) };
}

/** The claim sentences: the classification, then the loss change unless nothing is adjusted. */
export function subsequentEventsClaimText(
  language: ClaimLanguage,
  claims: SubsequentEventsClaims,
  figures: SubsequentEventsClaimFigures,
): readonly string[] {
  const table = words[language];
  const classification = table.classification[claims.classification];
  if (claims.classification === "non_adjusting") return [classification];
  return [classification, table.effect[claims.effect](figures)];
}
