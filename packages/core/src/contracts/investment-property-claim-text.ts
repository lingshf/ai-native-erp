import type { InvestmentPropertyFigures } from "./investment-property-calc.ts";
import type { InvestmentPropertyClaims } from "./investment-property-claims.ts";

// FAMA-54 (D1183 ③, S63 rule 31): the words for each claim value and the fixed note on changing
// models, in Chinese and English. The page, the demo answer and the Copilot instruction all take
// their sentences from here, chosen only by `result.claims`, so the three surfaces cannot say
// different things. A fair value loss of `none` says nothing.

export type ClaimLanguage = "zh" | "en";
/** The shown amounts a claim may quote, already formatted for the language. */
export interface ClaimFigures {
  /** m, the last compared year. */
  readonly years: number;
  /** |FV_m − CA_m|, without a sign. */
  readonly gap: string;
  readonly fairValue: string;
  readonly costCarrying: string;
}
type Claims = InvestmentPropertyClaims;
interface Language {
  readonly cumulative: Record<Claims["cumulative"], (figures: ClaimFigures) => string>;
  readonly fvLoss: (first: number, years: number) => string;
  readonly modeNote: string;
}

const zh: Language = {
  cumulative: {
    fvHigher: ({ years, gap, fairValue, costCarrying }) =>
      `到第 ${years} 年末，公允价值模式累计计入损益的金额比成本模式多 ${gap}，正好是公允价值 ${fairValue} 与成本模式账面价值 ${costCarrying} 之差。`,
    fvLower: ({ years, gap, fairValue, costCarrying }) =>
      `到第 ${years} 年末，公允价值模式累计计入损益的金额比成本模式少 ${gap}，正好是成本模式账面价值 ${costCarrying} 与公允价值 ${fairValue} 之差。`,
    equal: ({ years, costCarrying }) =>
      `到第 ${years} 年末，两种模式累计计入损益的金额相同，公允价值等于成本模式账面价值 ${costCarrying}。`,
  },
  fvLoss: (first, years) =>
    `公允价值模式下第 ${first} 年起有 ${years} 年公允价值下降，下降额直接计入当年损益；成本模式只计提折旧。`,
  modeNote:
    "按中国《企业会计准则第3号——投资性房地产》，同一企业只能采用一种后续计量模式；有确凿证据表明公允价值能够持续可靠取得时，可以由成本模式转为公允价值模式，按会计政策变更处理；已采用公允价值模式的，不得转为成本模式。",
};

/** "1 year", "3 years". */
const yearCount = (years: number) => `${years} year${years === 1 ? "" : "s"}`;

const en: Language = {
  cumulative: {
    fvHigher: ({ years, gap, fairValue, costCarrying }) =>
      `By the end of year ${years}, the fair value model has put ${gap} more into profit or loss than the cost model: exactly fair value ${fairValue} less cost-model carrying amount ${costCarrying}.`,
    fvLower: ({ years, gap, fairValue, costCarrying }) =>
      `By the end of year ${years}, the fair value model has put ${gap} less into profit or loss than the cost model: exactly cost-model carrying amount ${costCarrying} less fair value ${fairValue}.`,
    equal: ({ years, costCarrying }) =>
      `By the end of year ${years}, both models have put the same total into profit or loss: fair value equals cost-model carrying amount ${costCarrying}.`,
  },
  fvLoss: (first, years) =>
    `Under the fair value model the fair value falls in ${yearCount(years)} from year ${first}, each fall hitting that year's profit or loss; the cost model only depreciates.`,
  modeNote:
    "Under China's ASBE 3 an entity uses one model; with conclusive evidence of continuingly reliable fair values it may move from the cost model to the fair value model (a policy change) but may not change to the cost model.",
};

const words = { zh, en } as const;

/** The fixed note on changing models (ASBE 3 §§10–12), the same on every surface. */
export const investmentPropertyModeNote = (language: ClaimLanguage) => words[language].modeNote;

/** The amounts the claims quote, each passed through `format` (the page groups digits). */
export function investmentPropertyClaimFigures(
  { years, totals, end }: Pick<InvestmentPropertyFigures, "years" | "totals" | "end">,
  format: (value: string) => string = (value) => value,
): ClaimFigures {
  return {
    years,
    gap: format(totals.difference.replace(/^-/u, "")),
    fairValue: format(end.fairValue),
    costCarrying: format(end.costCarrying),
  };
}

/** Each claim's sentence in the answer's order; an empty string where nothing is said. */
export function investmentPropertyClaimText(
  language: ClaimLanguage,
  claims: Claims,
  figures: ClaimFigures,
) {
  const table = words[language];
  // The first loss year is null exactly when the claim is `none`.
  const first = claims.firstLossYear;
  return {
    cumulative: table.cumulative[claims.cumulative](figures),
    fvLoss: first === null ? "" : table.fvLoss(first, claims.lossYears),
  };
}
