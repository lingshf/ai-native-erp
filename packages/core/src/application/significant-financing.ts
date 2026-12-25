// FAMA-98 (D1364): the server side of FA-48 uses the browser's calculation unchanged. Its claims
// are decided once, inside the calculation, by `significantFinancingClaims` in the contracts
// layer; the context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/significant-financing.ts) and the demo answer (infra
// demo-ai-significant-financing.ts) only read it, with the words of -claim-text.ts.
import {
  type SignificantFinancingClaimSource,
  type SignificantFinancingClaims,
  type SignificantFinancingFigures,
  significantFinancingClaimSource,
} from "@erp/core/contracts/significant-financing";

export {
  calculateSignificantFinancing,
  type SignificantFinancingClaimFigures,
  type SignificantFinancingClaimSource,
  type SignificantFinancingClaims,
  type SignificantFinancingFigures,
  type SignificantFinancingInput,
  type SignificantFinancingResult,
  significantFinancingClaimFigures,
  significantFinancingClaimSentences,
  significantFinancingClaimValues,
  significantFinancingFactsText,
  significantFinancingFieldIssues,
  significantFinancingFields,
  significantFinancingTeaching,
} from "@erp/core/contracts/significant-financing";
export { significantFinancingInputSchema } from "@erp/core/contracts/significant-financing-schema";

/**
 * The whitelist (D1364): exactly these 7 keys. Table 1's two results, table 2's first and last
 * years (null under the expedient) and the claims; the four inputs are only in `input`, and the
 * year-by-year rows are never sent, so the context's size does not grow with the interval.
 */
export type SignificantFinancingContextResult = SignificantFinancingClaimSource & {
  readonly claims: SignificantFinancingClaims;
};

/** The figures the model may see, in the whitelist's order. */
export function significantFinancingContextResult(
  figures: SignificantFinancingFigures,
): SignificantFinancingContextResult {
  const { expedient, price } = figures.claims;
  return { ...significantFinancingClaimSource(figures), claims: { expedient, price } };
}
