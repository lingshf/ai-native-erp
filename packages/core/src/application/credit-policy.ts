// FAMA-60 (D1232): the server side of MA-25 uses the browser's calculation unchanged. Its claim is
// decided once, inside the calculation, by `creditPolicyClaims` in the contracts layer; the
// context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/credit-policy.ts) and the demo answer (infra demo-ai-credit-policy.ts) only
// read it, with the words of credit-policy-claim-text.ts.
import {
  type CreditPolicyClaims,
  type CreditPolicyColumn,
  type CreditPolicyFigures,
  creditPolicyItems,
} from "@erp/core/contracts/credit-policy";

export {
  type CreditPolicyClaims,
  type CreditPolicyColumn,
  type CreditPolicyFigures,
  type CreditPolicyInput,
  type CreditPolicyResult,
  calculateCreditPolicy,
  creditPolicyClaimFigures,
  creditPolicyClaimText,
  creditPolicyClaimValues,
  creditPolicyFieldIssues,
  creditPolicyItems,
  creditPolicyPrinciple,
} from "@erp/core/contracts/credit-policy";
export { creditPolicyInputSchema } from "@erp/core/contracts/credit-policy-schema";

/** The whitelist (D1232 ④): exactly four keys, each column exactly six; no status. */
export interface CreditPolicyContextResult {
  readonly current: CreditPolicyColumn;
  readonly proposed: CreditPolicyColumn;
  readonly delta: CreditPolicyColumn;
  readonly claims: CreditPolicyClaims;
}

const columnOf = (column: CreditPolicyColumn) =>
  Object.fromEntries(creditPolicyItems.map((item) => [item, column[item]])) as CreditPolicyColumn;

/** The figures the model may see, in the whitelist's order. */
export function creditPolicyContextResult(figures: CreditPolicyFigures): CreditPolicyContextResult {
  return {
    current: columnOf(figures.current),
    proposed: columnOf(figures.proposed),
    delta: columnOf(figures.delta),
    claims: { decision: figures.claims.decision },
  };
}
