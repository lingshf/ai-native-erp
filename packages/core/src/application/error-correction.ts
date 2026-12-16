// FAMA-67 (D1263): the server side of FA-35 uses the browser's calculation unchanged. Its claims
// are decided once, inside the calculation, by `errorCorrectionClaims` in the contracts layer;
// the context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/error-correction.ts) and the demo answer (infra
// demo-ai-error-correction.ts) only read it, with the words of -claim-text.ts.
import type {
  ErrorCorrectionClaims,
  ErrorCorrectionFigures,
} from "@erp/core/contracts/error-correction";

export {
  calculateErrorCorrection,
  type ErrorCorrectionClaims,
  type ErrorCorrectionFigures,
  type ErrorCorrectionInput,
  type ErrorCorrectionResult,
  errorCorrectionClaimFigures,
  errorCorrectionClaimText,
  errorCorrectionClaimValues,
  errorCorrectionFieldIssues,
  errorCorrectionTeaching,
} from "@erp/core/contracts/error-correction";
export { errorCorrectionInputSchema } from "@erp/core/contracts/error-correction-schema";

/** The whitelist (D1263): exactly six keys, the claims exactly two; no status. */
export interface ErrorCorrectionContextResult {
  readonly expenseAdjustment: string;
  readonly taxExpenseReduction: string;
  readonly netProfitReduction: string;
  readonly surplusReserveReduction: string;
  readonly retainedEarningsReduction: string;
  readonly claims: ErrorCorrectionClaims;
}

/** The figures the model may see, in the whitelist's order. */
export function errorCorrectionContextResult(
  figures: ErrorCorrectionFigures,
): ErrorCorrectionContextResult {
  const { claims } = figures;
  return {
    expenseAdjustment: figures.expenseAdjustment,
    taxExpenseReduction: figures.taxExpenseReduction,
    netProfitReduction: figures.netProfitReduction,
    surplusReserveReduction: figures.surplusReserveReduction,
    retainedEarningsReduction: figures.retainedEarningsReduction,
    claims: { method: claims.method, effect: claims.effect },
  };
}
