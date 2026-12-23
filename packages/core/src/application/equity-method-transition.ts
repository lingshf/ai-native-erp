// FAMA-86 (D1331): the server side of FA-42 uses the browser's calculation unchanged. Its claims
// are decided once, inside the calculation, by `equityMethodTransitionClaims` in the contracts
// layer; the context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/equity-method-transition.ts) and the demo answer (infra
// demo-ai-equity-method-transition.ts) only read it, with the words of -claim-text.ts.
import type {
  EquityMethodTransitionClaims,
  EquityMethodTransitionFigures,
} from "@erp/core/contracts/equity-method-transition";

export {
  calculateEquityMethodTransition,
  type EquityMethodTransitionClaimFigures,
  type EquityMethodTransitionClaims,
  type EquityMethodTransitionFigures,
  type EquityMethodTransitionInput,
  type EquityMethodTransitionInvalid,
  type EquityMethodTransitionResult,
  equityMethodTransitionClaimFigures,
  equityMethodTransitionClaimText,
  equityMethodTransitionClaimValues,
  equityMethodTransitionFieldIssues,
  equityMethodTransitionFieldText,
  equityMethodTransitionTeaching,
} from "@erp/core/contracts/equity-method-transition";
export { equityMethodTransitionInputSchema } from "@erp/core/contracts/equity-method-transition-schema";

/** The whitelist (D1331): exactly the fifteen figures and the two claims; no status. */
export type EquityMethodTransitionContextResult = Omit<EquityMethodTransitionFigures, "status">;

/** The figures the model may see, in the whitelist's order. */
export function equityMethodTransitionContextResult(
  figures: EquityMethodTransitionFigures,
): EquityMethodTransitionContextResult {
  const claims: EquityMethodTransitionClaims = {
    initialDifference: figures.claims.initialDifference,
    disposal: figures.claims.disposal,
  };
  return {
    remainingPercent: figures.remainingPercent,
    disposedCarryingAmount: figures.disposedCarryingAmount,
    disposalGain: figures.disposalGain,
    remainingCost: figures.remainingCost,
    retainedFairShare: figures.retainedFairShare,
    costLessShare: figures.costLessShare,
    costAdjustment: figures.costAdjustment,
    priorShare: figures.priorShare,
    currentShare: figures.currentShare,
    ociShare: figures.ociShare,
    adjustedCarryingAmount: figures.adjustedCarryingAmount,
    retainedEarningsAdjustment: figures.retainedEarningsAdjustment,
    surplusReserve: figures.surplusReserve,
    undistributedProfit: figures.undistributedProfit,
    investmentIncome: figures.investmentIncome,
    claims,
  };
}
