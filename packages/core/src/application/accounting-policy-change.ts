// FAMA-69 (D1271): the server side of FA-36 uses the browser's calculation unchanged. Its claims
// are decided once, inside the calculation, by `accountingPolicyChangeClaims` in the contracts
// layer; the context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/accounting-policy-change.ts) and the demo answer (infra
// demo-ai-accounting-policy-change.ts) only read it, with the words of -claim-text.ts.
import type {
  AccountingPolicyChangeClaims,
  AccountingPolicyChangeFigures,
} from "@erp/core/contracts/accounting-policy-change";

export {
  type AccountingPolicyChangeClaims,
  type AccountingPolicyChangeFigures,
  type AccountingPolicyChangeInput,
  type AccountingPolicyChangeResult,
  accountingPolicyChangeClaimFigures,
  accountingPolicyChangeClaimText,
  accountingPolicyChangeClaimValues,
  accountingPolicyChangeFieldIssues,
  accountingPolicyChangeFieldText,
  accountingPolicyChangeTeaching,
  calculateAccountingPolicyChange,
} from "@erp/core/contracts/accounting-policy-change";
export { accountingPolicyChangeInputSchema } from "@erp/core/contracts/accounting-policy-change-schema";

/**
 * The whitelist (D1271): exactly ten keys, the claims exactly three; no status. The first five
 * are null when the change is applied prospectively.
 */
export interface AccountingPolicyChangeContextResult {
  readonly earlierTaxEffect: string | null;
  readonly priorOpeningAdjustment: string | null;
  readonly priorTaxEffect: string | null;
  readonly priorNetProfitAdjustment: string | null;
  readonly cumulativeEffect: string | null;
  readonly surplusReserveAdjustment: string;
  readonly retainedEarningsAdjustment: string;
  readonly currentTaxEffect: string;
  readonly currentNetProfitEffect: string;
  readonly claims: AccountingPolicyChangeClaims;
}

/** The figures the model may see, in the whitelist's order. */
export function accountingPolicyChangeContextResult(
  figures: AccountingPolicyChangeFigures,
): AccountingPolicyChangeContextResult {
  const { claims } = figures;
  return {
    earlierTaxEffect: figures.earlierTaxEffect,
    priorOpeningAdjustment: figures.priorOpeningAdjustment,
    priorTaxEffect: figures.priorTaxEffect,
    priorNetProfitAdjustment: figures.priorNetProfitAdjustment,
    cumulativeEffect: figures.cumulativeEffect,
    surplusReserveAdjustment: figures.surplusReserveAdjustment,
    retainedEarningsAdjustment: figures.retainedEarningsAdjustment,
    currentTaxEffect: figures.currentTaxEffect,
    currentNetProfitEffect: figures.currentNetProfitEffect,
    claims: { method: claims.method, cumulative: claims.cumulative, current: claims.current },
  };
}
