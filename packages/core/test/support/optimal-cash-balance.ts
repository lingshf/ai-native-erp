// FAMA-61 (D1233): shared helpers for MA-26's core tests — the page's calculation of a wire input
// and its field issues as "path code".
import {
  calculateOptimalCashBalance,
  type OptimalCashBalanceFigures,
  type OptimalCashBalanceInput,
} from "@erp/core/application";

/** The figures of a valid input. */
export function figuresOf(input: OptimalCashBalanceInput): OptimalCashBalanceFigures {
  const result = calculateOptimalCashBalance(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

/** Each field issue as "path code", in Tab order; empty when the input calculates. */
export function codesOf(input: OptimalCashBalanceInput): string[] {
  const result = calculateOptimalCashBalance(input);
  return result.status === "fieldIssues"
    ? result.issues.map(({ path, code }) => `${path.join(".")} ${code}`)
    : [];
}
