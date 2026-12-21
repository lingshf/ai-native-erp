// FAMA-75 (D1309): shared helpers for FA-38's core tests — the page's calculation of a wire input,
// its field issues as "field code" (or the broken whole-set rule), the D990 cell (the two claims),
// the result without its schedule and the claim and detail sentences with digits grouped as the
// page shows them.
import {
  calculateLessorLease,
  type LessorLeaseFigures,
  type LessorLeaseInput,
  lessorLeaseClaimFigures,
  lessorLeaseClaimInputs,
  lessorLeaseClaimText,
  lessorLeaseDetailText,
} from "@erp/core/application";

/** The figures of a valid input. */
export function figuresOf(input: LessorLeaseInput): LessorLeaseFigures {
  const result = calculateLessorLease(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

/** The figures in the result's order without the schedule, as the textbook expectations are. */
export function headlineOf(input: LessorLeaseInput) {
  const { schedule: _, ...headline } = figuresOf(input);
  return headline;
}

/** Each field issue as "field code", or each broken whole-set rule; empty when valid. */
export function codesOf(input: LessorLeaseInput): string[] {
  const result = calculateLessorLease(input);
  if (result.status === "fieldIssues")
    return result.issues.map(({ field, code }) => `${field} ${code}`);
  return result.status === "invalid" ? result.issues.map(({ code }) => code) : [];
}

/** The result's two claims, as one line. */
export const cellOf = (input: LessorLeaseInput) => {
  const { term, presentValue } = figuresOf(input).claims;
  return `${term} ${presentValue}`;
};

/** The four D990 cells (D1309 ⑥): term × presentValue, all reachable. */
export const everyCell = ["met", "notMet"].flatMap((term) =>
  ["met", "notMet"].map((presentValue) => `${term} ${presentValue}`),
);

/** "436181.54" → "436,181.54", as the page groups digits. */
export const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");

/** A decimal string as whole cents. */
export const cents = (text: string) => BigInt(text.replace(".", ""));

export type Language = "zh" | "en";

/** The two claim sentences, then the detail sentence, amounts grouped. */
export function claimText(language: Language, input: LessorLeaseInput) {
  const result = figuresOf(input);
  const figures = lessorLeaseClaimFigures(result, lessorLeaseClaimInputs(input), grouped);
  return [
    ...lessorLeaseClaimText(language, result.claims, figures),
    lessorLeaseDetailText(language, result.classification, figures),
  ];
}
