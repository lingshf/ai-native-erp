import type { SustainableGrowthClaims, SustainableGrowthGap } from "./sustainable-growth-claims.ts";
import {
  type SustainableGrowthInput,
  sustainableGrowthFieldText,
} from "./sustainable-growth-fields.ts";

// FAMA-80 (D1316 ⑤, S63 rule 31, D1253 ②): the words for each claim value, the method sentence
// and the teaching paragraph, in Chinese and English, word for word as the PO's recompute script
// (recompute-fama80.py, METHOD, GAP and TEACH) counts them. The page, the demo answer and the
// Copilot instruction take their sentences from here, chosen only by `result.claims`.

export type ClaimLanguage = "zh" | "en";
/** The percentages the sentences quote, already formatted for the language, without "%". */
export interface SustainableGrowthClaimFigures {
  /** b and gp, the inputs. */
  readonly retentionRatio: string;
  readonly plannedGrowth: string;
  readonly returnOnEquity: string;
  readonly sustainableGrowth: string;
  readonly requiredRetention: string;
}
type Say = (figures: SustainableGrowthClaimFigures) => string;
interface Language {
  readonly gap: Record<SustainableGrowthGap, Say>;
  readonly method: Say;
  readonly teaching: readonly string[];
}

const zh: Language = {
  gap: {
    within: (f) =>
      `计划增长率 ${f.plannedGrowth}% 不超过可持续增长率 ${f.sustainableGrowth}%，不必增发新股或改变经营效率、财务政策。`,
    retentionCloses: (f) =>
      `计划增长率 ${f.plannedGrowth}% 超过可持续增长率 ${f.sustainableGrowth}%；其他比率不变时，利润留存率需提高到 ${f.requiredRetention}%。`,
    retentionCannotClose: (f) =>
      `计划增长率 ${f.plannedGrowth}% 超过可持续增长率 ${f.sustainableGrowth}%；其他比率不变时所需利润留存率 ${f.requiredRetention}% 超过 100%，只提高留存做不到，需提高经营效率、财务杠杆或增发新股。`,
  },
  method: (f) =>
    `权益净利率为 ${f.returnOnEquity}%，可持续增长率 = ${f.returnOnEquity}% × ${f.retentionRatio}% ÷（1 − ${f.returnOnEquity}% × ${f.retentionRatio}%）= ${f.sustainableGrowth}%。`,
  teaching: [
    "可持续增长率是不增发新股、不回购股票，经营效率和财务政策不变时，销售所能达到的最大增长率。",
    "按期末权益计算，可持续增长率 = 权益净利率 × 利润留存率 ÷（1 − 权益净利率 × 利润留存率）。",
    "计划增长率超过它时，需要提高销售净利率、资产周转率、权益乘数或利润留存率，或者增发新股，否则资金不足。",
  ],
};

const en: Language = {
  gap: {
    within: (f) =>
      `Planned growth of ${f.plannedGrowth}% does not exceed the ${f.sustainableGrowth}% sustainable rate, so no new shares or change in efficiency or financial policy is needed.`,
    retentionCloses: (f) =>
      `Planned growth of ${f.plannedGrowth}% exceeds the ${f.sustainableGrowth}% sustainable rate; with the other ratios unchanged, retention must rise to ${f.requiredRetention}%.`,
    retentionCannotClose: (f) =>
      `Planned growth of ${f.plannedGrowth}% exceeds the ${f.sustainableGrowth}% sustainable rate; with the other ratios unchanged it needs retention of ${f.requiredRetention}%, above 100%, so the company must improve efficiency, raise leverage or issue shares.`,
  },
  method: (f) =>
    `Return on equity is ${f.returnOnEquity}%, so the sustainable growth rate is ${f.returnOnEquity}% × ${f.retentionRatio}% ÷ (1 − ${f.returnOnEquity}% × ${f.retentionRatio}%) = ${f.sustainableGrowth}%.`,
  teaching: [
    "The sustainable growth rate is the highest sales growth a company can reach without issuing or buying back shares while its efficiency and financial policy stay unchanged.",
    "On closing balances it equals return on equity × retention ÷ (1 − return on equity × retention).",
    "Growth above it needs a higher margin, turnover, equity multiplier or retention, or new shares; otherwise funds run short.",
  ],
};

const words = { zh, en } as const;

/** The teaching paragraph's three sentences, the same on every surface. */
export const sustainableGrowthTeaching = (language: ClaimLanguage) => words[language].teaching;

/** The shown result the sentences read, as decimal strings. */
export type SustainableGrowthClaimSource = Omit<
  SustainableGrowthClaimFigures,
  "retentionRatio" | "plannedGrowth"
>;
/** The two inputs the sentences quote, as normalised two-place texts. */
export interface SustainableGrowthClaimInputs {
  readonly retentionRatio: string;
  readonly plannedGrowth: string;
}

/** b and gp as the sentences quote them, normalised to two places. */
export const sustainableGrowthClaimInputs = (
  input: SustainableGrowthInput,
): SustainableGrowthClaimInputs => ({
  retentionRatio: sustainableGrowthFieldText("retentionRatio", input.retentionRatio),
  plannedGrowth: sustainableGrowthFieldText("plannedGrowth", input.plannedGrowth),
});

/** The figures the sentences quote, each passed through `format` (the page groups digits). */
export function sustainableGrowthClaimFigures(
  result: SustainableGrowthClaimSource,
  inputs: SustainableGrowthClaimInputs,
  format: (value: string) => string = (value) => value,
): SustainableGrowthClaimFigures {
  return {
    retentionRatio: format(inputs.retentionRatio),
    plannedGrowth: format(inputs.plannedGrowth),
    returnOnEquity: format(result.returnOnEquity),
    sustainableGrowth: format(result.sustainableGrowth),
    requiredRetention: format(result.requiredRetention),
  };
}

/** The method sentence, then the gap claim. */
export function sustainableGrowthClaimText(
  language: ClaimLanguage,
  claims: SustainableGrowthClaims,
  figures: SustainableGrowthClaimFigures,
): readonly string[] {
  const table = words[language];
  return [table.method(figures), table.gap[claims.gap](figures)];
}
