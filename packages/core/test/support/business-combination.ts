// FAMA-79 (D1315): shared helpers for FA-39's core tests — the page's calculation of a wire input,
// its field issues as "field code", the D990 cell (the two claims), and the claim sentences with
// digits grouped as the page shows them.
import {
  type BusinessCombinationFigures,
  type BusinessCombinationInput,
  businessCombinationClaimFigures,
  businessCombinationClaimInputs,
  businessCombinationClaimText,
  calculateBusinessCombination,
} from "@erp/core/application";

/** The figures of a valid input. */
export function figuresOf(input: BusinessCombinationInput): BusinessCombinationFigures {
  const result = calculateBusinessCombination(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

/** Each field issue as "field code"; empty when valid. */
export function codesOf(input: BusinessCombinationInput): string[] {
  const result = calculateBusinessCombination(input);
  return result.status === "fieldIssues"
    ? result.issues.map(({ field, code }) => `${field} ${code}`)
    : [];
}

/** The result's two claims, as one line. */
export const cellOf = (input: BusinessCombinationInput) => {
  const { controlType, consideration } = figuresOf(input).claims;
  return `${controlType} ${consideration}`;
};

/** The four D990 cells (D1315 ⑤): controlType × consideration, all reachable. */
export const everyCell = ["nonCommon", "common"].flatMap((controlType) =>
  ["exceeds", "notExceeds"].map((consideration) => `${controlType} ${consideration}`),
);

/** "8000000.00" → "8,000,000.00", as the page groups digits. */
export const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");

/** A decimal string as whole cents; null (a figure of the other type) as zero. */
export const cents = (text: string | null) => BigInt((text ?? "0").replace(".", ""));

export type Language = "zh" | "en";

/** The two claim sentences, amounts grouped. */
export function claimText(language: Language, input: BusinessCombinationInput) {
  const result = figuresOf(input);
  const inputs = businessCombinationClaimInputs(input);
  const figures = businessCombinationClaimFigures(result, inputs, grouped);
  return businessCombinationClaimText(language, result.claims, figures);
}
