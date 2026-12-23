// FAMA-84 (D1326): the server side of FA-41 uses the browser's calculation unchanged. Its claim is
// decided once, inside the calculation, by `definedBenefitPlanClaims` in the contracts layer; the
// context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/defined-benefit-plan.ts) and the demo answer (infra
// demo-ai-defined-benefit-plan.ts) only read it, with the words of -claim-text.ts.
import type {
  DefinedBenefitPlanClaims,
  DefinedBenefitPlanFigures,
} from "@erp/core/contracts/defined-benefit-plan";

export {
  calculateDefinedBenefitPlan,
  type DefinedBenefitPlanClaimFigures,
  type DefinedBenefitPlanClaims,
  type DefinedBenefitPlanFigures,
  type DefinedBenefitPlanInput,
  type DefinedBenefitPlanInvalid,
  type DefinedBenefitPlanResult,
  definedBenefitPlanClaimFigures,
  definedBenefitPlanClaimText,
  definedBenefitPlanClaimValues,
  definedBenefitPlanFieldIssues,
  definedBenefitPlanFieldText,
  definedBenefitPlanTeaching,
} from "@erp/core/contracts/defined-benefit-plan";
export { definedBenefitPlanInputSchema } from "@erp/core/contracts/defined-benefit-plan-schema";

/** The whitelist (D1326): exactly the eleven amounts and the one claim; no status. */
export type DefinedBenefitPlanContextResult = Omit<DefinedBenefitPlanFigures, "status">;

/** The figures the model may see, in the whitelist's order. */
export function definedBenefitPlanContextResult(
  figures: DefinedBenefitPlanFigures,
): DefinedBenefitPlanContextResult {
  const claims: DefinedBenefitPlanClaims = { remeasurement: figures.claims.remeasurement };
  return {
    interestCost: figures.interestCost,
    interestIncome: figures.interestIncome,
    netInterest: figures.netInterest,
    profitOrLoss: figures.profitOrLoss,
    expectedObligation: figures.expectedObligation,
    actuarialLoss: figures.actuarialLoss,
    expectedAssets: figures.expectedAssets,
    returnExcludingInterest: figures.returnExcludingInterest,
    otherComprehensiveIncome: figures.otherComprehensiveIncome,
    openingNetLiability: figures.openingNetLiability,
    closingNetLiability: figures.closingNetLiability,
    claims,
  };
}
