// FAMA-60 (D1232): shared helpers for MA-25's core tests — the page's calculation of a wire input
// and its field issues as "path code".
import {
  type CreditPolicyFigures,
  type CreditPolicyInput,
  calculateCreditPolicy,
} from "@erp/core/application";

/** The figures of a valid input. */
export function figuresOf(input: CreditPolicyInput): CreditPolicyFigures {
  const result = calculateCreditPolicy(input);
  if (result.status !== "calculated") throw new Error(`no figures for ${JSON.stringify(input)}`);
  return result;
}

/** Each field issue as "path code", in Tab order; empty when the input calculates. */
export function codesOf(input: CreditPolicyInput): string[] {
  const result = calculateCreditPolicy(input);
  return result.status === "fieldIssues"
    ? result.issues.map(({ path, code }) => `${path.join(".")} ${code}`)
    : [];
}
