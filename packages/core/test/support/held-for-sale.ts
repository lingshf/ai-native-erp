// FAMA-64 (D1256): shared helpers for FA-33's core tests — the page's calculation of a wire input,
// its field issues as "field code", its whole-set rule codes, the D990 branch (the two claims) and
// the claim sentences with digits grouped as the page shows them.
import {
  calculateHeldForSale,
  type HeldForSaleFigures,
  type HeldForSaleInput,
  heldForSaleClaimFigures,
  heldForSaleClaimText,
} from "@erp/core/application";

/** The figures of a valid input. */
export function figuresOf(input: HeldForSaleInput): HeldForSaleFigures {
  const result = calculateHeldForSale(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

/** Each field issue as "field code", in Tab order; empty when the fields are valid. */
export function codesOf(input: HeldForSaleInput): string[] {
  const result = calculateHeldForSale(input);
  return result.status === "fieldIssues"
    ? result.issues.map(({ field, code }) => `${field} ${code}`)
    : [];
}

/** The whole-set rule codes in order; empty when the input calculates or a field is wrong. */
export function ruleCodesOf(input: HeldForSaleInput): string[] {
  const result = calculateHeldForSale(input);
  return result.status === "invalid" ? result.issues.map(({ code }) => code) : [];
}

/** The result's two claims, as one line. */
export const branchOf = (input: HeldForSaleInput) => {
  const { classification, remeasurement } = figuresOf(input).claims;
  return `${classification} ${remeasurement}`;
};

/** The seven reachable D990 branches (D1256 ④); `none reversal` cannot occur. */
export const everyBranch = [
  "impaired impairment",
  "impaired reversal",
  "impaired capped",
  "impaired none",
  "none impairment",
  "none capped",
  "none none",
];

/** "50000.00" → "50,000.00", as the page groups digits. */
export const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");

export type Language = "zh" | "en";

/** The two claim sentences of a valid input, amounts grouped. */
export function claimText(language: Language, input: HeldForSaleInput) {
  const figures = figuresOf(input);
  return heldForSaleClaimText(language, figures.claims, heldForSaleClaimFigures(figures, grouped));
}
