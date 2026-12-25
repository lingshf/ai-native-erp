// FAMA-99 (D1365): the server side of MA-46 uses the browser's calculation unchanged. Its claims
// are decided once, inside the calculation, by `capitalStructureClaims` in the contracts layer;
// the context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/capital-structure.ts) and the demo answer (infra
// demo-ai-capital-structure.ts) only read it, with the words of -claim-text.ts. A tie's plans
// are recomputed from the input (`capitalStructureTiedPlans`) and are not in the whitelist.
import type {
  CapitalStructureClaims,
  CapitalStructureFigures,
  CapitalStructurePlanFigures,
} from "@erp/core/contracts/capital-structure";

export {
  type CapitalStructureClaimFigures,
  type CapitalStructureClaims,
  type CapitalStructureFigures,
  type CapitalStructureInput,
  type CapitalStructureInvalid,
  type CapitalStructurePlanFigures,
  type CapitalStructureResult,
  calculateCapitalStructure,
  capitalStructureClaimFigures,
  capitalStructureClaimText,
  capitalStructureClaimValues,
  capitalStructureCloseText,
  capitalStructureFactsText,
  capitalStructureFieldIssues,
  capitalStructureFields,
  capitalStructureMethodText,
  capitalStructureTeaching,
  capitalStructureTiedPlans,
} from "@erp/core/contracts/capital-structure";
export { capitalStructureInputSchema } from "@erp/core/contracts/capital-structure-schema";

/**
 * The whitelist (D1365): exactly six keys. Each plan's four shown values, the after-tax EBIT,
 * the leverage gain and the claims; the thirteen inputs are only in `input`.
 */
export interface CapitalStructureContextResult {
  readonly plan1: CapitalStructurePlanFigures;
  readonly plan2: CapitalStructurePlanFigures;
  readonly plan3: CapitalStructurePlanFigures;
  readonly afterTaxEbit: string;
  readonly leverageGain: string;
  readonly claims: CapitalStructureClaims;
}

const planFigures = (plan: CapitalStructurePlanFigures): CapitalStructurePlanFigures => ({
  costOfEquity: plan.costOfEquity,
  equityValue: plan.equityValue,
  enterpriseValue: plan.enterpriseValue,
  weightedAverageCost: plan.weightedAverageCost,
});

/** The figures the model may see, in the whitelist's order. */
export function capitalStructureContextResult(
  figures: CapitalStructureFigures,
): CapitalStructureContextResult {
  const { claims } = figures;
  return {
    plan1: planFigures(figures.plan1),
    plan2: planFigures(figures.plan2),
    plan3: planFigures(figures.plan3),
    afterTaxEbit: figures.afterTaxEbit,
    leverageGain: figures.leverageGain,
    claims: { best: claims.best, leverage: claims.leverage },
  };
}
