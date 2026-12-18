// FAMA-71 (D1285): shared helpers for MA-30's core tests — the page's calculation of a wire input,
// its field issues as "field code", the D990 branch (the two claims) and the claim sentences with
// digits grouped and M and P normalised as the page shows them.
import {
  type BondValuationFigures,
  type BondValuationInput,
  bondValuationClaimFigures,
  bondValuationClaimText,
  bondValuationFieldText,
  calculateBondValuation,
} from "@erp/core/application";

/** The figures of a valid input. */
export function figuresOf(input: BondValuationInput): BondValuationFigures {
  const result = calculateBondValuation(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

/** Each field issue as "field code", in Tab order; empty when the fields are valid. */
export function codesOf(input: BondValuationInput): string[] {
  const result = calculateBondValuation(input);
  return result.status === "fieldIssues"
    ? result.issues.map(({ field, code }) => `${field} ${code}`)
    : [];
}

/** The result's two claims, as one line. */
export const branchOf = (input: BondValuationInput) => {
  const { pricing, decision } = figuresOf(input).claims;
  return `${pricing} ${decision}`;
};

/** The nine D990 branches (D1285 ④): pricing × decision, all reachable. */
export const everyBranch = ["premium", "par", "discount"].flatMap((pricing) =>
  ["worth", "notWorth", "equal"].map((decision) => `${pricing} ${decision}`),
);

/** "-20000.00" → "-20,000.00", as the page groups digits. */
export const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");

export type Language = "zh" | "en";

/** The claim sentences of a valid input, amounts grouped and M and P as the page echoes them. */
export function claimText(language: Language, input: BondValuationInput) {
  const figures = figuresOf(input);
  const inputs = {
    faceValue: bondValuationFieldText("faceValue", input.faceValue),
    price: bondValuationFieldText("price", input.price),
  };
  return bondValuationClaimText(
    language,
    figures.claims,
    bondValuationClaimFigures(figures, inputs, grouped),
  );
}
