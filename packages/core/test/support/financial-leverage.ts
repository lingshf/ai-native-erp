// FAMA-65 (D1258): shared helpers for MA-27's core tests — the page's calculation of a wire input,
// its field issues as "field code", its whole-set rule codes, the D990 branch (the three claims)
// and the claim sentences with digits grouped as the page shows them.
import {
  calculateFinancialLeverage,
  type FinancialLeverageFigures,
  type FinancialLeverageInput,
  financialLeverageClaimFigures,
  financialLeverageClaimText,
} from "@erp/core/application";

/** The figures of a valid input. */
export function figuresOf(input: FinancialLeverageInput): FinancialLeverageFigures {
  const result = calculateFinancialLeverage(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

/** Each field issue as "field code", in Tab order; empty when the fields are valid. */
export function codesOf(input: FinancialLeverageInput): string[] {
  const result = calculateFinancialLeverage(input);
  return result.status === "fieldIssues"
    ? result.issues.map(({ field, code }) => `${field} ${code}`)
    : [];
}

/** The whole-set rule codes in order; empty when the input calculates or a field is wrong. */
export function ruleCodesOf(input: FinancialLeverageInput): string[] {
  const result = calculateFinancialLeverage(input);
  return result.status === "invalid" ? result.issues.map(({ code }) => code) : [];
}

/** The result's three claims, as one line. */
export const branchOf = (input: FinancialLeverageInput) => {
  const { choice, leverageDefined, shownTie } = figuresOf(input).claims;
  return `${choice} ${leverageDefined} ${shownTie}`;
};

/** The twelve reachable D990 branches (D1258 ④); the other fifteen of 3 × 3 × 3 cannot occur. */
export const everyBranch = [
  "debt both none",
  "debt both eps",
  "debt both ebit",
  "indifferent both none",
  "equity both none",
  "equity both eps",
  "equity both ebit",
  "equity equityOnly none",
  "equity equityOnly eps",
  "equity equityOnly ebit",
  "equity neither none",
  "equity neither eps",
];

/** "-1500000.0000" → "-1,500,000.0000": only the whole part is grouped, as the page does. */
export const grouped = (value: string) => {
  const [whole = "", fraction] = value.split(".");
  const wholeGrouped = whole.replace(/\B(?=(\d{3})+$)/gu, ",");
  return fraction === undefined ? wholeGrouped : `${wholeGrouped}.${fraction}`;
};

export type Language = "zh" | "en";

/** The two claim sentences of a valid input, figures grouped. */
export function claimText(language: Language, input: FinancialLeverageInput) {
  const figures = figuresOf(input);
  return financialLeverageClaimText(
    language,
    figures.claims,
    financialLeverageClaimFigures(figures, grouped),
  );
}
