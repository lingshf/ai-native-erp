// FAMA-59 (D1225): shared helpers for FA-30's core tests — the page's calculation of a wire input
// and its field issues as "field code".
import {
  calculateDebtRestructuring,
  type DebtRestructuringFigures,
  type DebtRestructuringInput,
} from "@erp/core/application";

/** The figures of a valid input. */
export function figuresOf(input: DebtRestructuringInput): DebtRestructuringFigures {
  const result = calculateDebtRestructuring(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

/** Each field issue as "field code", in Tab order; empty when the input calculates. */
export function codesOf(input: DebtRestructuringInput): string[] {
  const result = calculateDebtRestructuring(input);
  return result.status === "fieldIssues"
    ? result.issues.map(({ field, code }) => `${field} ${code}`)
    : [];
}

/** The result's method and claims as one line, "method creditor debtor". */
export const claimLine = ({ method, claims }: DebtRestructuringFigures) =>
  `${method} ${claims.creditor} ${claims.debtor}`;

/** Every combination: method × creditor claim × debtor claim (D1225: all 18 are reachable). */
export const everyCombination = ["asset", "equity"].flatMap((method) =>
  ["loss", "none", "gain"].flatMap((creditor) =>
    ["gain", "none", "loss"].map((debtor) => `${method} ${creditor} ${debtor}`),
  ),
);
