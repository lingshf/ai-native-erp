// FAMA-68 (D1265): the server side of MA-28 uses the browser's calculation unchanged. Its claims
// are decided once, inside the calculation, by `dividendPolicyClaims` in the contracts layer;
// the context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/dividend-policy.ts) and the demo answer (infra demo-ai-dividend-policy.ts)
// only read it, with the words of -claim-text.ts.
import {
  type DividendPolicyClaims,
  type DividendPolicyFigures,
  dividendPolicyFieldText,
} from "@erp/core/contracts/dividend-policy";

export {
  calculateDividendPolicy,
  type DividendPolicyClaims,
  type DividendPolicyFigures,
  type DividendPolicyInput,
  type DividendPolicyResult,
  dividendPolicyClaimFigures,
  dividendPolicyClaimText,
  dividendPolicyClaimValues,
  dividendPolicyFieldIssues,
  dividendPolicyTeaching,
} from "@erp/core/contracts/dividend-policy";
export { dividendPolicyInputSchema } from "@erp/core/contracts/dividend-policy-schema";

/** The whitelist (D1265): exactly eight keys, the claims exactly two; no status. */
export interface DividendPolicyContextResult {
  readonly equityNeed: string;
  readonly residualDividend: string;
  readonly residualRetained: string;
  readonly externalEquity: string;
  readonly fixedDividend: string;
  readonly fixedRetained: string;
  readonly difference: string;
  readonly claims: DividendPolicyClaims;
}

/** The figures the model may see, in the whitelist's order. */
export function dividendPolicyContextResult(
  figures: DividendPolicyFigures,
): DividendPolicyContextResult {
  const { claims } = figures;
  return {
    equityNeed: figures.equityNeed,
    residualDividend: figures.residualDividend,
    residualRetained: figures.residualRetained,
    externalEquity: figures.externalEquity,
    fixedDividend: figures.fixedDividend,
    fixedRetained: figures.fixedRetained,
    difference: figures.difference,
    claims: { residual: claims.residual, comparison: claims.comparison },
  };
}

/** The payout ratio as the claim sentences quote it, e.g. "40.00%". */
export const dividendPolicyPayoutText = (payoutRatio: string) =>
  `${dividendPolicyFieldText(payoutRatio)}%`;
