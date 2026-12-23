import type { PortfolioRiskRow } from "./portfolio-risk-calc.ts";
import type { PortfolioRiskChoice, PortfolioRiskClaims } from "./portfolio-risk-claims.ts";
import {
  type PortfolioRiskField,
  type PortfolioRiskInput,
  portfolioRiskFields,
  portfolioRiskFieldText,
  portfolioRiskFieldUnits,
} from "./portfolio-risk-fields.ts";

// FAMA-83 (D1322 ④, S63 rule 31, D1253 ②): the words for each claim value, the method sentence
// and the teaching paragraph, in Chinese and English, word for word as the PO's recompute script
// (recompute-fama83.py, METHOD, CHOICE and TEACH) counts them. The page, the demo answer and the
// Copilot instruction take their sentences from here, chosen only by `result.claims`.

export type ClaimLanguage = "zh" | "en";
/** The six inputs, four results and the lower standard deviation, formatted, no "%". */
export type PortfolioRiskClaimFigures = Readonly<
  Record<PortfolioRiskField | PortfolioRiskRow | "lowerStdDev", string>
>;
type Say = (figures: PortfolioRiskClaimFigures) => string;
interface Language {
  readonly choice: Record<PortfolioRiskChoice, Say>;
  readonly method: Say;
  readonly teaching: readonly string[];
}

const zh: Language = {
  choice: {
    noReduction: (f) =>
      `组合标准差 ${f.portfolioStdDev}% 等于加权平均标准差 ${f.weightedStdDev}%，按本页口径这一组合没有分散风险。`,
    belowLowerAsset: (f) =>
      `组合标准差 ${f.portfolioStdDev}% 低于两种证券中较低的标准差 ${f.lowerStdDev}%，按本页口径组合的波动比单独持有任一种证券都小。`,
    belowWeightedAverage: (f) =>
      `组合标准差 ${f.portfolioStdDev}% 低于加权平均标准差 ${f.weightedStdDev}%，但不低于两种证券中较低的标准差 ${f.lowerStdDev}%，按本页口径组合分散了一部分风险。`,
  },
  method: (f) =>
    `组合预期报酬率 = ${f.weightA}% × ${f.returnA}% + ${f.weightB}% × ${f.returnB}% = ${f.portfolioReturn}%；组合标准差 = √（${f.weightA}%² × ${f.stdDevA}%² + ${f.weightB}%² × ${f.stdDevB}%² + 2 × ${f.weightA}% × ${f.weightB}% × ${f.correlation} × ${f.stdDevA}% × ${f.stdDevB}%）= ${f.portfolioStdDev}%；加权平均标准差 = ${f.weightA}% × ${f.stdDevA}% + ${f.weightB}% × ${f.stdDevB}% = ${f.weightedStdDev}%。`,
  teaching: [
    "组合的预期报酬率是两种证券预期报酬率按投资比例的加权平均。",
    "两种证券都有风险、各投一部分时，组合标准差只在相关系数为 1 时等于两种证券标准差的加权平均，相关系数小于 1 时低于加权平均。",
    "相关系数越小，组合标准差越低；相关系数为 −1 时组合标准差可以降到 0。",
  ],
};

const en: Language = {
  choice: {
    noReduction: (f) =>
      `The ${f.portfolioStdDev}% portfolio standard deviation equals the ${f.weightedStdDev}% weighted average, so on this page's basis the portfolio spreads no risk.`,
    belowLowerAsset: (f) =>
      `The ${f.portfolioStdDev}% portfolio standard deviation is below ${f.lowerStdDev}%, the lower of the two securities', so on this page's basis it varies less than either security alone.`,
    belowWeightedAverage: (f) =>
      `The ${f.portfolioStdDev}% portfolio standard deviation is below the ${f.weightedStdDev}% weighted average but not below ${f.lowerStdDev}%, the lower of the two, so on this page's basis it spreads part of the risk.`,
  },
  method: (f) =>
    `Portfolio return = ${f.weightA}% × ${f.returnA}% + ${f.weightB}% × ${f.returnB}% = ${f.portfolioReturn}%; portfolio standard deviation = √(${f.weightA}%² × ${f.stdDevA}%² + ${f.weightB}%² × ${f.stdDevB}%² + 2 × ${f.weightA}% × ${f.weightB}% × ${f.correlation} × ${f.stdDevA}% × ${f.stdDevB}%) = ${f.portfolioStdDev}%; weighted average standard deviation = ${f.weightA}% × ${f.stdDevA}% + ${f.weightB}% × ${f.stdDevB}% = ${f.weightedStdDev}%.`,
  teaching: [
    "The portfolio's expected return is the average of the two, weighted by the shares invested.",
    "When both securities are risky and both are held, its standard deviation equals the weighted average of the two only when the correlation is 1, and is lower when the correlation is below 1.",
    "The lower the correlation, the lower the portfolio standard deviation; at −1 it can fall to 0.",
  ],
};

const words = { zh, en } as const;

/** The teaching paragraph's three sentences, the same on every surface. */
export const portfolioRiskTeaching = (language: ClaimLanguage) => words[language].teaching;

/** The four shown results the sentences quote, as decimal strings. */
export type PortfolioRiskClaimSource = Readonly<Record<PortfolioRiskRow, string>>;

/**
 * The figures the sentences quote: the inputs normalised to two places, the four results and
 * the lower of the two standard deviations, each passed through `format` (the page's own).
 */
export function portfolioRiskClaimFigures(
  result: PortfolioRiskClaimSource,
  input: PortfolioRiskInput,
  format: (value: string) => string = (value) => value,
): PortfolioRiskClaimFigures {
  const inputs = portfolioRiskFields.map((field) => [
    field,
    format(portfolioRiskFieldText(input[field])),
  ]);
  const lowerField =
    portfolioRiskFieldUnits(input.stdDevA) < portfolioRiskFieldUnits(input.stdDevB)
      ? "stdDevA"
      : "stdDevB";
  return {
    ...(Object.fromEntries(inputs) as Record<PortfolioRiskField, string>),
    weightB: format(result.weightB),
    portfolioReturn: format(result.portfolioReturn),
    portfolioStdDev: format(result.portfolioStdDev),
    weightedStdDev: format(result.weightedStdDev),
    lowerStdDev: format(portfolioRiskFieldText(input[lowerField])),
  };
}

/** The method sentence, then the diversification claim. */
export function portfolioRiskClaimText(
  language: ClaimLanguage,
  claims: PortfolioRiskClaims,
  figures: PortfolioRiskClaimFigures,
): readonly string[] {
  const table = words[language];
  return [table.method(figures), table.choice[claims.diversification](figures)];
}
