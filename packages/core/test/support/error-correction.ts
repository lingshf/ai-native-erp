// FAMA-67 (D1263): shared helpers for FA-35's core tests — the page's calculation of a wire input,
// its field issues as "field code", the D990 branch (the two claims) and the claim sentences with
// digits grouped as the page shows them.
import {
  calculateErrorCorrection,
  type ErrorCorrectionFigures,
  type ErrorCorrectionInput,
  errorCorrectionClaimFigures,
  errorCorrectionClaimText,
} from "@erp/core/application";

/** The figures of a valid input. */
export function figuresOf(input: ErrorCorrectionInput): ErrorCorrectionFigures {
  const result = calculateErrorCorrection(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

/** Each field issue as "field code", in Tab order; empty when the fields are valid. */
export function codesOf(input: ErrorCorrectionInput): string[] {
  const result = calculateErrorCorrection(input);
  return result.status === "fieldIssues"
    ? result.issues.map(({ field, code }) => `${field} ${code}`)
    : [];
}

/** The result's two claims, as one line. */
export const branchOf = (input: ErrorCorrectionInput) => {
  const { method, effect } = figuresOf(input).claims;
  return `${method} ${effect}`;
};

/** The six D990 branches (D1263 ④): every method meets every effect. */
export const everyBranch = ["retrospective_restatement", "current_period"].flatMap((method) =>
  ["profit_overstated", "profit_understated", "none"].map((effect) => `${method} ${effect}`),
);

/** "-50000.00" → "-50,000.00", as the page groups digits. */
export const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");

export type Language = "zh" | "en";

/** The claim sentences of a valid input, the amount grouped. */
export function claimText(language: Language, input: ErrorCorrectionInput) {
  const figures = figuresOf(input);
  return errorCorrectionClaimText(
    language,
    figures.claims,
    errorCorrectionClaimFigures(figures, grouped),
  );
}
