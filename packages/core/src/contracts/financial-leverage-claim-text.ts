import type {
  FinancialLeverageChoice,
  FinancialLeverageClaims,
  FinancialLeverageDefined,
} from "./financial-leverage-claims.ts";

// FAMA-65 (D1258 ④, S63 rule 31): the words for each claim value and the teaching principle, in
// Chinese and English. The page, the demo answer and the Copilot instruction take their sentences
// from here, chosen only by `result.claims`, so the three surfaces cannot say different things.
// When two shown figures are the same, the sentence says the difference is in the unrounded values
// and never compares the two equal figures.

export type ClaimLanguage = "zh" | "en";
/** The figures the sentences quote, already formatted for the language. */
export interface FinancialLeverageClaimFigures {
  readonly ebit: string;
  readonly indifferenceEbit: string;
  readonly indifferenceEps: string;
  readonly equityEps: string;
  readonly equityFinancialLeverage: string;
  readonly debtFinancialLeverage: string;
  readonly equityTotalLeverage: string;
  readonly debtTotalLeverage: string;
}
type Say = (figures: FinancialLeverageClaimFigures) => string;
type Better = Exclude<FinancialLeverageChoice, "indifferent">;
interface Language {
  readonly choice: Record<FinancialLeverageChoice, Say>;
  /** Added to the choice sentence when only the two EPS are shown the same. */
  readonly epsTie: Say;
  /** Replaces the choice sentence when EBIT and EBIT* are shown the same. */
  readonly ebitTie: Record<Better, Say>;
  readonly leverage: Record<FinancialLeverageDefined, Say>;
  readonly stop: string;
  readonly principle: readonly string[];
}

const zh: Language = {
  choice: {
    debt: (f) =>
      `预计息税前利润 ${f.ebit} 高于每股收益无差别点 ${f.indifferenceEbit}，增加债务（方案乙）的每股收益更高`,
    equity: (f) =>
      `预计息税前利润 ${f.ebit} 低于每股收益无差别点 ${f.indifferenceEbit}，增发股票（方案甲）的每股收益更高`,
    indifferent: (f) =>
      `预计息税前利润等于每股收益无差别点 ${f.indifferenceEbit}，两方案的每股收益相等，都是 ${f.indifferenceEps}`,
  },
  epsTie: (f) => `；两方案每股收益按四位小数显示都是 ${f.equityEps}，差异来自未舍入的值`,
  ebitTie: {
    debt: (f) =>
      `预计息税前利润与每股收益无差别点按分显示都是 ${f.indifferenceEbit}；按未舍入的值，息税前利润略高于无差别点，增加债务（方案乙）的每股收益更高，差异来自未舍入的值`,
    equity: (f) =>
      `预计息税前利润与每股收益无差别点按分显示都是 ${f.indifferenceEbit}；按未舍入的值，息税前利润略低于无差别点，增发股票（方案甲）的每股收益更高，差异来自未舍入的值`,
  },
  leverage: {
    both: (f) =>
      `财务杠杆系数：方案甲 ${f.equityFinancialLeverage}，方案乙 ${f.debtFinancialLeverage}；总杠杆系数：方案甲 ${f.equityTotalLeverage}，方案乙 ${f.debtTotalLeverage}`,
    equityOnly: (f) =>
      `方案乙的息税前利润不高于利息与税前优先股股利之和，财务杠杆系数不适用；方案甲为 ${f.equityFinancialLeverage}`,
    neither: () => "两方案的息税前利润都不高于利息与税前优先股股利之和，财务杠杆系数都不适用",
  },
  stop: "。",
  principle: [
    "经营杠杆系数等于边际贡献除以息税前利润；财务杠杆系数等于息税前利润除以扣除利息与税前优先股股利后的余额；总杠杆系数是两者之积。",
    "每股收益无差别点是两种筹资方式每股收益相等时的息税前利润。",
    "预计息税前利润高于无差别点时债务筹资的每股收益更高，低于时股权筹资更高；这只比较每股收益，不考虑风险。",
  ],
};

const en: Language = {
  choice: {
    debt: (f) =>
      `Expected EBIT ${f.ebit} is above the EPS indifference point ${f.indifferenceEbit}, so additional debt (plan B) gives the higher EPS`,
    equity: (f) =>
      `Expected EBIT ${f.ebit} is below the EPS indifference point ${f.indifferenceEbit}, so new shares (plan A) give the higher EPS`,
    indifferent: (f) =>
      `Expected EBIT equals the EPS indifference point ${f.indifferenceEbit}; both plans give the same EPS, ${f.indifferenceEps}`,
  },
  epsTie: (f) =>
    `; both plans' EPS shows as ${f.equityEps} to four places, and the difference is in the unrounded values`,
  ebitTie: {
    debt: (f) =>
      `Expected EBIT and the EPS indifference point both show as ${f.indifferenceEbit} to the cent; unrounded, EBIT is slightly above the point, so additional debt (plan B) gives the higher EPS, and the difference is in the unrounded values`,
    equity: (f) =>
      `Expected EBIT and the EPS indifference point both show as ${f.indifferenceEbit} to the cent; unrounded, EBIT is slightly below the point, so new shares (plan A) give the higher EPS, and the difference is in the unrounded values`,
  },
  leverage: {
    both: (f) =>
      `Financial leverage: plan A ${f.equityFinancialLeverage}, plan B ${f.debtFinancialLeverage}; total leverage: plan A ${f.equityTotalLeverage}, plan B ${f.debtTotalLeverage}`,
    equityOnly: (f) =>
      `Under plan B, EBIT does not exceed interest plus pre-tax preferred dividends, so its financial leverage is not applicable; plan A's is ${f.equityFinancialLeverage}`,
    neither: () =>
      "Under both plans, EBIT does not exceed interest plus pre-tax preferred dividends, so financial leverage is not applicable to either",
  },
  stop: ".",
  principle: [
    "DOL is contribution margin over EBIT; DFL is EBIT over what remains after interest and pre-tax preferred dividends; DTL is their product.",
    "The EPS indifference point is the EBIT at which both financing plans give the same EPS.",
    "Above the point debt financing gives the higher EPS, below it equity does; this compares EPS only, not risk.",
  ],
};

const words = { zh, en } as const;

/** The teaching principle's three sentences, the same on every surface. */
export const financialLeveragePrinciple = (language: ClaimLanguage) => words[language].principle;

interface QuotedResult {
  readonly ebit: string;
  readonly indifferenceEbit: string;
  readonly indifferenceEps: string;
  readonly equityPlan: QuotedPlan;
  readonly debtPlan: QuotedPlan;
}
interface QuotedPlan {
  readonly eps: string;
  readonly financialLeverage: string | null;
  readonly totalLeverage: string | null;
}

/** The figures the sentences quote, each passed through `format`; a missing ratio is never said. */
export function financialLeverageClaimFigures(
  result: QuotedResult,
  format: (value: string) => string = (value) => value,
): FinancialLeverageClaimFigures {
  const optional = (value: string | null) => (value === null ? "" : format(value));
  const { equityPlan, debtPlan } = result;
  return {
    ebit: format(result.ebit),
    indifferenceEbit: format(result.indifferenceEbit),
    indifferenceEps: format(result.indifferenceEps),
    equityEps: format(equityPlan.eps),
    equityFinancialLeverage: optional(equityPlan.financialLeverage),
    debtFinancialLeverage: optional(debtPlan.financialLeverage),
    equityTotalLeverage: optional(equityPlan.totalLeverage),
    debtTotalLeverage: optional(debtPlan.totalLeverage),
  };
}

/** The choice sentence as `shownTie` adds to or replaces it. */
function choiceText(
  table: Language,
  claims: FinancialLeverageClaims,
  f: FinancialLeverageClaimFigures,
) {
  const { choice, shownTie } = claims;
  if (shownTie === "ebit" && choice !== "indifferent") return table.ebitTie[choice](f);
  return table.choice[choice](f) + (shownTie === "eps" ? table.epsTie(f) : "");
}

/** The two claim sentences: where financial leverage applies, then the better plan. */
export function financialLeverageClaimText(
  language: ClaimLanguage,
  claims: FinancialLeverageClaims,
  figures: FinancialLeverageClaimFigures,
) {
  const table = words[language];
  return {
    leverage: table.leverage[claims.leverageDefined](figures) + table.stop,
    choice: choiceText(table, claims, figures) + table.stop,
  };
}
