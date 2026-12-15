// FAMA-57 (D1213): shared helpers for MA-24's core tests — the page's calculation of a wire input
// and its field issues as "field code".
import {
  calculateEconomicValueAdded,
  type EconomicValueAddedFigures,
  type EconomicValueAddedInput,
} from "@erp/core/application";

/** The figures of a valid input. */
export function figuresOf(input: EconomicValueAddedInput): EconomicValueAddedFigures {
  const result = calculateEconomicValueAdded(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

/** Each field issue as "field code", in Tab order; empty when the input calculates. */
export function codesOf(input: EconomicValueAddedInput): string[] {
  const result = calculateEconomicValueAdded(input);
  return result.status === "fieldIssues"
    ? result.issues.map(({ path, code }) => `${path.join(".")} ${code}`)
    : [];
}

/** The claims as one line, "value profit". */
export const claimLine = ({ claims }: EconomicValueAddedFigures) =>
  `${claims.value} ${claims.profit}`;

/** Every claim combination, value by profit (D1213 ③: all six are reachable). */
export const everyCombination = ["created", "breakEven", "destroyed"].flatMap((value) =>
  ["profitable", "notProfitable"].map((profit) => `${value} ${profit}`),
);
