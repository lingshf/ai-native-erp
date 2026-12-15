// FAMA-58 (D1217): the server side of FA-29 uses the browser's calculation unchanged. Its claims
// are decided once, inside the calculation, by `shareBasedPaymentClaims` in the contracts layer;
// the context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/share-based-payment.ts) and the demo answer (infra
// demo-ai-share-based-payment.ts) only read it, with the words of -claim-text.ts.
import type {
  ShareBasedPaymentClaims,
  ShareBasedPaymentExercise,
  ShareBasedPaymentFigures,
  ShareBasedPaymentYear,
} from "@erp/core/contracts/share-based-payment";

export {
  type ShareBasedPaymentClaims,
  type ShareBasedPaymentFigures,
  type ShareBasedPaymentInput,
  type ShareBasedPaymentResult,
  calculateShareBasedPayment,
  shareBasedPaymentClaimFigures,
  shareBasedPaymentClaimText,
  shareBasedPaymentClaimValues,
  shareBasedPaymentFieldIssues,
  shareBasedPaymentPrinciple,
} from "@erp/core/contracts/share-based-payment";
export { shareBasedPaymentInputSchema } from "@erp/core/contracts/share-based-payment-schema";

/**
 * The whitelist (D1217): exactly five keys; each year exactly four, the exercise (or null)
 * exactly six and the claims exactly two; no status.
 */
export interface ShareBasedPaymentContextResult {
  readonly years: readonly ShareBasedPaymentYear[];
  readonly vested: number;
  readonly totalExpense: string;
  readonly exercise: ShareBasedPaymentExercise | null;
  readonly claims: ShareBasedPaymentClaims;
}

const exerciseOf = (exercise: ShareBasedPaymentExercise): ShareBasedPaymentExercise => ({
  shares: exercise.shares,
  cash: exercise.cash,
  transfer: exercise.transfer,
  shareCapital: exercise.shareCapital,
  premium: exercise.premium,
  remaining: exercise.remaining,
});

/** The figures the model may see, in the whitelist's order. */
export function shareBasedPaymentContextResult(
  figures: ShareBasedPaymentFigures,
): ShareBasedPaymentContextResult {
  return {
    years: figures.years.map(({ year, vesting, cumulative, expense }) => ({
      year,
      vesting,
      cumulative,
      expense,
    })),
    vested: figures.vested,
    totalExpense: figures.totalExpense,
    exercise: figures.exercise ? exerciseOf(figures.exercise) : null,
    claims: { reversal: figures.claims.reversal, exercise: figures.claims.exercise },
  };
}
