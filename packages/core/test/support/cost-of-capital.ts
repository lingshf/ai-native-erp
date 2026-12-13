// FAMA-56 (D1195): shared helpers for MA-23's core tests — the page's calculation of a wire input
// and its field issues as "field code".
import {
  type CostOfCapitalFigures,
  type CostOfCapitalInput,
  calculateCostOfCapital,
} from "@erp/core/application";

/** The figures of a valid input. */
export function figuresOf(input: CostOfCapitalInput): CostOfCapitalFigures {
  const result = calculateCostOfCapital(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

/** Each field issue as "field code", in Tab order; empty when the input calculates. */
export function codesOf(input: CostOfCapitalInput): string[] {
  const result = calculateCostOfCapital(input);
  return result.status === "fieldIssues"
    ? result.issues.map(({ path, code }) => `${path.join(".")} ${code}`)
    : [];
}

/** The claims as one line, "debt equityGap". */
export const claimLine = ({ claims }: CostOfCapitalFigures) => `${claims.debt} ${claims.equityGap}`;

/** Every claim combination, debt by equity estimate (D1195 ③: all nine are reachable). */
export const everyCombination = ["absent", "cheaper", "notCheaper"].flatMap((debt) =>
  ["capmHigher", "ddmHigher", "equal"].map((gap) => `${debt} ${gap}`),
);
