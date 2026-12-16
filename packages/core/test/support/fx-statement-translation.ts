// FAMA-63 (D1251): shared helpers for FA-32's core tests — the page's calculation of a wire input,
// its field issues as "field code", and the D990 branch (claim × the typed net profit's sign).
import {
  calculateFxStatementTranslation,
  type FxStatementTranslationFigures,
  type FxStatementTranslationInput,
  fxStatementTranslationProfitSign,
} from "@erp/core/application";

/** The figures of a valid input. */
export function figuresOf(input: FxStatementTranslationInput): FxStatementTranslationFigures {
  const result = calculateFxStatementTranslation(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

/** Each field issue as "field code", in Tab order; empty when the fields are valid. */
export function codesOf(input: FxStatementTranslationInput): string[] {
  const result = calculateFxStatementTranslation(input);
  return result.status === "fieldIssues"
    ? result.issues.map(({ field, code }) => `${field} ${code}`)
    : [];
}

/** The result's claim and the typed net profit's sign, as one line. */
export const branchOf = (input: FxStatementTranslationInput) =>
  `${figuresOf(input).claims.differenceSign} ${fxStatementTranslationProfitSign(input.netProfit)}`;

/** The nine D990 branches (D1251 ④). */
export const everyBranch = ["gain", "loss", "none"].flatMap((sign) =>
  ["profit", "loss", "zero"].map((profit) => `${sign} ${profit}`),
);
