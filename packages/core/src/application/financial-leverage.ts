// FAMA-65 (D1258): the server side of MA-27 uses the browser's calculation unchanged. Its claims
// are decided once, inside the calculation, by `financialLeverageClaims` in the contracts layer;
// the context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/financial-leverage.ts) and the demo answer (infra
// demo-ai-financial-leverage.ts) only read it, with the words of -claim-text.ts.
import type {
  FinancialLeverageClaims,
  FinancialLeverageFigures,
  FinancialLeveragePlan,
} from "@erp/core/contracts/financial-leverage";

export {
  calculateFinancialLeverage,
  type FinancialLeverageClaims,
  type FinancialLeverageFigures,
  type FinancialLeverageInput,
  type FinancialLeverageInvalid,
  type FinancialLeveragePlan,
  type FinancialLeverageResult,
  financialLeverageClaimFigures,
  financialLeverageClaimText,
  financialLeverageClaimValues,
  financialLeverageFieldIssues,
  financialLeveragePrinciple,
} from "@erp/core/contracts/financial-leverage";
export { financialLeverageInputSchema } from "@erp/core/contracts/financial-leverage-schema";

/** The whitelist (D1258): exactly seven keys, each plan five, the claims three; no a_p. */
export interface FinancialLeverageContextResult {
  readonly ebit: string;
  readonly operatingLeverage: string;
  readonly indifferenceEbit: string;
  readonly indifferenceEps: string;
  readonly equityPlan: FinancialLeveragePlan;
  readonly debtPlan: FinancialLeveragePlan;
  readonly claims: FinancialLeverageClaims;
}

/** One plan's five figures, in the whitelist's order. */
function contextPlan(plan: FinancialLeveragePlan): FinancialLeveragePlan {
  return {
    interest: plan.interest,
    shares: plan.shares,
    eps: plan.eps,
    financialLeverage: plan.financialLeverage,
    totalLeverage: plan.totalLeverage,
  };
}

/** The figures the model may see, in the whitelist's order. */
export function financialLeverageContextResult(
  figures: FinancialLeverageFigures,
): FinancialLeverageContextResult {
  const { claims } = figures;
  return {
    ebit: figures.ebit,
    operatingLeverage: figures.operatingLeverage,
    indifferenceEbit: figures.indifferenceEbit,
    indifferenceEps: figures.indifferenceEps,
    equityPlan: contextPlan(figures.equityPlan),
    debtPlan: contextPlan(figures.debtPlan),
    claims: {
      choice: claims.choice,
      leverageDefined: claims.leverageDefined,
      shownTie: claims.shownTie,
    },
  };
}
