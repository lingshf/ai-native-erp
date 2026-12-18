// FAMA-71 (D1285): the server side of MA-30 uses the browser's calculation unchanged. Its claims
// are decided once, inside the calculation, by `bondValuationClaims` in the contracts layer; the
// context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/bond-valuation.ts) and the demo answer (infra demo-ai-bond-valuation.ts)
// only read it, with the words of -claim-text.ts.
import type { BondValuationClaims, BondValuationFigures } from "@erp/core/contracts/bond-valuation";

export {
  type BondValuationClaims,
  type BondValuationFigures,
  type BondValuationInput,
  type BondValuationResult,
  bondValuationClaimFigures,
  bondValuationClaimText,
  bondValuationClaimValues,
  bondValuationFieldIssues,
  bondValuationFieldText,
  bondValuationTeaching,
  calculateBondValuation,
} from "@erp/core/contracts/bond-valuation";
export { bondValuationInputSchema } from "@erp/core/contracts/bond-valuation-schema";

/** The whitelist (D1285): exactly six keys, the claims exactly two; no status. */
export interface BondValuationContextResult {
  readonly annualInterest: string;
  readonly interestPresentValue: string;
  readonly principalPresentValue: string;
  readonly bondValue: string;
  readonly valueLessPrice: string;
  readonly claims: BondValuationClaims;
}

/** The figures the model may see, in the whitelist's order. */
export function bondValuationContextResult(
  figures: BondValuationFigures,
): BondValuationContextResult {
  const { claims } = figures;
  return {
    annualInterest: figures.annualInterest,
    interestPresentValue: figures.interestPresentValue,
    principalPresentValue: figures.principalPresentValue,
    bondValue: figures.bondValue,
    valueLessPrice: figures.valueLessPrice,
    claims: { pricing: claims.pricing, decision: claims.decision },
  };
}
