// FAMA-79 (D1315): the server side of FA-39 uses the browser's calculation unchanged. Its claims
// are decided once, inside the calculation, by `businessCombinationClaims` in the contracts
// layer; the context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/business-combination.ts) and the demo answer (infra
// demo-ai-business-combination.ts) only read it, with the words of -claim-text.ts. The entry is
// shown on the page only and never reaches the model.
import type {
  BusinessCombinationClaims,
  BusinessCombinationFigures,
} from "@erp/core/contracts/business-combination";

export {
  type BusinessCombinationClaims,
  type BusinessCombinationFigures,
  type BusinessCombinationInput,
  type BusinessCombinationResult,
  businessCombinationClaimFigures,
  businessCombinationClaimInputs,
  businessCombinationClaimText,
  businessCombinationClaimValues,
  businessCombinationFieldIssues,
  businessCombinationFieldText,
  businessCombinationTeaching,
  calculateBusinessCombination,
} from "@erp/core/contracts/business-combination";
export { businessCombinationInputSchema } from "@erp/core/contracts/business-combination-schema";

/**
 * The whitelist (D1315): exactly ten keys, the claims exactly two; no status, no entry. The first
 * four are null under common control, the next five when not under it.
 */
export interface BusinessCombinationContextResult {
  readonly fairShare: string | null;
  readonly goodwill: string | null;
  readonly bargainGain: string | null;
  readonly nonControllingInterest: string | null;
  readonly bookShare: string | null;
  readonly difference: string | null;
  readonly premiumReduced: string | null;
  readonly retainedReduced: string | null;
  readonly premiumAdded: string | null;
  readonly claims: BusinessCombinationClaims;
}

/** The figures the model may see, in the whitelist's order. */
export function businessCombinationContextResult(
  figures: BusinessCombinationFigures,
): BusinessCombinationContextResult {
  const { claims } = figures;
  return {
    fairShare: figures.fairShare,
    goodwill: figures.goodwill,
    bargainGain: figures.bargainGain,
    nonControllingInterest: figures.nonControllingInterest,
    bookShare: figures.bookShare,
    difference: figures.difference,
    premiumReduced: figures.premiumReduced,
    retainedReduced: figures.retainedReduced,
    premiumAdded: figures.premiumAdded,
    claims: { controlType: claims.controlType, consideration: claims.consideration },
  };
}
