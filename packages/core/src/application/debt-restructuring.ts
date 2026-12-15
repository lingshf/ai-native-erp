// FAMA-59 (D1225): the server side of FA-30 uses the browser's calculation unchanged. Its claims
// are decided once, inside the calculation, by `debtRestructuringClaims` in the contracts layer;
// the context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/debt-restructuring.ts) and the demo answer (infra
// demo-ai-debt-restructuring.ts) only read it, with the words of -claim-text.ts.
import type {
  DebtRestructuringClaims,
  DebtRestructuringCreditor,
  DebtRestructuringDebtor,
  DebtRestructuringFigures,
  DebtRestructuringMethod,
} from "@erp/core/contracts/debt-restructuring";

export {
  type DebtRestructuringClaims,
  type DebtRestructuringFigures,
  type DebtRestructuringInput,
  type DebtRestructuringResult,
  calculateDebtRestructuring,
  debtRestructuringClaimFigures,
  debtRestructuringClaimText,
  debtRestructuringClaimValues,
  debtRestructuringFieldIssues,
  debtRestructuringPrinciple,
} from "@erp/core/contracts/debt-restructuring";
export { debtRestructuringInputSchema } from "@erp/core/contracts/debt-restructuring-schema";

/**
 * The whitelist (D1225 ④): exactly four keys; the creditor exactly three, the debtor one (asset)
 * or four (equity) and the claims exactly two; no status and no entries.
 */
export interface DebtRestructuringContextResult {
  readonly method: DebtRestructuringMethod;
  readonly creditor: DebtRestructuringCreditor;
  readonly debtor: DebtRestructuringDebtor;
  readonly claims: DebtRestructuringClaims;
}

const debtorOf = (debtor: DebtRestructuringDebtor): DebtRestructuringDebtor =>
  "premium" in debtor
    ? {
        fairValue: debtor.fairValue,
        shareCapital: debtor.shareCapital,
        premium: debtor.premium,
        gain: debtor.gain,
      }
    : { gain: debtor.gain };

/** The figures the model may see, in the whitelist's order. */
export function debtRestructuringContextResult(
  figures: DebtRestructuringFigures,
): DebtRestructuringContextResult {
  const { carrying, cost, gain } = figures.creditor;
  return {
    method: figures.method,
    creditor: { carrying, cost, gain },
    debtor: debtorOf(figures.debtor),
    claims: { creditor: figures.claims.creditor, debtor: figures.claims.debtor },
  };
}
