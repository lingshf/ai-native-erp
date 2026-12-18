// FAMA-72 (D1290): shared helpers for MA-31's core tests — the page's calculation of a wire input,
// its field issues as "field code", the D990 branch (the two claims) and the claim sentences with
// digits grouped and g, rs and P normalised as the page shows them.
import {
  calculateStockValuation,
  type StockValuationFigures,
  type StockValuationInput,
  stockValuationClaimFigures,
  stockValuationClaimText,
  stockValuationFieldText,
} from "@erp/core/application";

/** The figures of a valid input. */
export function figuresOf(input: StockValuationInput): StockValuationFigures {
  const result = calculateStockValuation(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

/** Each field issue as "field code", or each broken whole-set rule; empty when valid. */
export function codesOf(input: StockValuationInput): string[] {
  const result = calculateStockValuation(input);
  if (result.status === "fieldIssues")
    return result.issues.map(({ field, code }) => `${field} ${code}`);
  return result.status === "invalid" ? result.issues.map(({ code }) => code) : [];
}

/** The result's two claims, as one line. */
export const branchOf = (input: StockValuationInput) => {
  const { growth, decision } = figuresOf(input).claims;
  return `${growth} ${decision}`;
};

/** The six D990 branches (D1290 ⑤): growth × decision, all reachable. */
export const everyBranch = ["zero", "constant"].flatMap((growth) =>
  ["worth", "notWorth", "equal"].map((decision) => `${growth} ${decision}`),
);

/** "-20000.00" → "-20,000.00", as the page groups digits. */
export const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");

export type Language = "zh" | "en";

/** The claim sentences of a valid input, amounts grouped and g, rs and P as the page echoes them. */
export function claimText(language: Language, input: StockValuationInput) {
  const figures = figuresOf(input);
  const inputs = {
    growthRate: stockValuationFieldText(input.growthRate),
    requiredReturn: stockValuationFieldText(input.requiredReturn),
    price: stockValuationFieldText(input.price),
  };
  return stockValuationClaimText(
    language,
    figures.claims,
    stockValuationClaimFigures(figures, inputs, grouped),
  );
}
