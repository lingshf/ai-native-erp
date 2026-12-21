// FAMA-73 (D1299): shared helpers for MA-32's core tests — the page's calculation of a wire input,
// its field issues as "field code", the D990 cell (the two claims) and the claim sentences with
// digits grouped and ND normalised as the page shows them.
import {
  calculateEnterpriseValuation,
  type EnterpriseValuationFigures,
  type EnterpriseValuationInput,
  enterpriseValuationClaimFigures,
  enterpriseValuationClaimText,
  enterpriseValuationFieldText,
} from "@erp/core/application";

/** The figures of a valid input. */
export function figuresOf(input: EnterpriseValuationInput): EnterpriseValuationFigures {
  const result = calculateEnterpriseValuation(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

/** Each field issue as "field code", or each broken whole-set rule; empty when valid. */
export function codesOf(input: EnterpriseValuationInput): string[] {
  const result = calculateEnterpriseValuation(input);
  if (result.status === "fieldIssues")
    return result.issues.map(({ field, code }) => `${field} ${code}`);
  return result.status === "invalid" ? result.issues.map(({ code }) => code) : [];
}

/** The result's two claims, as one line. */
export const cellOf = (input: EnterpriseValuationInput) => {
  const { terminal, equity } = figuresOf(input).claims;
  return `${terminal} ${equity}`;
};

/** The four D990 cells (D1299 ⑤): terminal × equity, all reachable. */
export const everyCell = ["dominant", "notDominant"].flatMap((terminal) =>
  ["positive", "nonPositive"].map((equity) => `${terminal} ${equity}`),
);

/** "-5652.90" → "-5,652.90", as the page groups digits. */
export const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");

export type Language = "zh" | "en";

/** The claim sentences of a valid input, amounts grouped and ND as the page echoes it. */
export function claimText(language: Language, input: EnterpriseValuationInput) {
  const figures = figuresOf(input);
  const netDebt = enterpriseValuationFieldText(input.netDebt);
  return enterpriseValuationClaimText(
    language,
    figures.claims,
    enterpriseValuationClaimFigures(figures, netDebt, grouped),
  );
}
