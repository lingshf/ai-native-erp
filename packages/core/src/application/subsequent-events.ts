// FAMA-66 (D1261): the server side of FA-34 uses the browser's calculation unchanged. Its claims
// are decided once, inside the calculation, by `subsequentEventsClaims` in the contracts layer;
// the context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/subsequent-events.ts) and the demo answer (infra
// demo-ai-subsequent-events.ts) only read it, with the words of -claim-text.ts.
import type {
  SubsequentEventsClaims,
  SubsequentEventsFigures,
} from "@erp/core/contracts/subsequent-events";

export {
  calculateSubsequentEvents,
  type SubsequentEventsClaims,
  type SubsequentEventsFigures,
  type SubsequentEventsInput,
  type SubsequentEventsResult,
  subsequentEventsClaimFigures,
  subsequentEventsClaimText,
  subsequentEventsClaimValues,
  subsequentEventsFieldIssues,
  subsequentEventsTeaching,
} from "@erp/core/contracts/subsequent-events";
export { subsequentEventsInputSchema } from "@erp/core/contracts/subsequent-events-schema";

/** The whitelist (D1261): exactly six keys, the claims exactly two; no status. */
export interface SubsequentEventsContextResult {
  readonly lossAdjustment: string;
  readonly taxExpenseReduction: string;
  readonly netProfitReduction: string;
  readonly surplusReserveReduction: string;
  readonly retainedEarningsReduction: string;
  readonly claims: SubsequentEventsClaims;
}

/** The figures the model may see, in the whitelist's order. */
export function subsequentEventsContextResult(
  figures: SubsequentEventsFigures,
): SubsequentEventsContextResult {
  const { claims } = figures;
  return {
    lossAdjustment: figures.lossAdjustment,
    taxExpenseReduction: figures.taxExpenseReduction,
    netProfitReduction: figures.netProfitReduction,
    surplusReserveReduction: figures.surplusReserveReduction,
    retainedEarningsReduction: figures.retainedEarningsReduction,
    claims: { classification: claims.classification, effect: claims.effect },
  };
}
