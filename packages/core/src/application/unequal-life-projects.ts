// FAMA-97 (D1362): the server side of MA-45 uses the browser's calculation unchanged. Its claims
// are decided once, inside the calculation, by `unequalLifeProjectsClaims` in the contracts
// layer; the context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/unequal-life-projects.ts) and the demo answer (infra
// demo-ai-unequal-life-projects.ts) only read it, with the words of -claim-text.ts.
import type {
  UnequalLifeProjectsClaims,
  UnequalLifeProjectsFigures,
  UnequalLifeProjectsProjectFigures,
} from "@erp/core/contracts/unequal-life-projects";

export {
  calculateUnequalLifeProjects,
  type UnequalLifeProjectsClaimFigures,
  type UnequalLifeProjectsClaims,
  type UnequalLifeProjectsFigures,
  type UnequalLifeProjectsInput,
  type UnequalLifeProjectsInvalid,
  type UnequalLifeProjectsProjectFigures,
  type UnequalLifeProjectsResult,
  unequalLifeProjectsClaimFigures,
  unequalLifeProjectsClaimText,
  unequalLifeProjectsClaimValues,
  unequalLifeProjectsCloseText,
  unequalLifeProjectsFactsText,
  unequalLifeProjectsFieldIssues,
  unequalLifeProjectsFields,
  unequalLifeProjectsMethodText,
  unequalLifeProjectsTeaching,
} from "@erp/core/contracts/unequal-life-projects";
export { unequalLifeProjectsInputSchema } from "@erp/core/contracts/unequal-life-projects-schema";

/**
 * The whitelist (D1362): exactly four keys. Each project's five shown values, the common period
 * and the claims; the seven inputs are only in `input`.
 */
export interface UnequalLifeProjectsContextResult {
  readonly projectA: UnequalLifeProjectsProjectFigures;
  readonly projectB: UnequalLifeProjectsProjectFigures;
  readonly commonLife: string;
  readonly claims: UnequalLifeProjectsClaims;
}

const projectFigures = (
  column: UnequalLifeProjectsProjectFigures,
): UnequalLifeProjectsProjectFigures => ({
  annuityFactor: column.annuityFactor,
  netPresentValue: column.netPresentValue,
  equivalentAnnuity: column.equivalentAnnuity,
  commonPeriodValue: column.commonPeriodValue,
  timesInvested: column.timesInvested,
});

/** The figures the model may see, in the whitelist's order. */
export function unequalLifeProjectsContextResult(
  figures: UnequalLifeProjectsFigures,
): UnequalLifeProjectsContextResult {
  const { claims } = figures;
  return {
    projectA: projectFigures(figures.projectA),
    projectB: projectFigures(figures.projectB),
    commonLife: figures.commonLife,
    claims: { choice: claims.choice, naive: claims.naive },
  };
}
