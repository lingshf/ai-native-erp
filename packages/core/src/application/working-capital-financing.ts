// FAMA-91 (D1341): the server side of MA-42 uses the browser's calculation unchanged. Its claims
// are decided once, inside the calculation, by `workingCapitalFinancingClaims` in the contracts
// layer; the context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/working-capital-financing.ts) and the demo answer (infra
// demo-ai-working-capital-financing.ts) only read it, with the words of -claim-text.ts.
import type {
  WorkingCapitalFinancingClaims,
  WorkingCapitalFinancingFigures,
  WorkingCapitalFinancingPointFigures,
} from "@erp/core/contracts/working-capital-financing";

export {
  type WorkingCapitalFinancingClaimFigures,
  type WorkingCapitalFinancingClaims,
  type WorkingCapitalFinancingFigures,
  type WorkingCapitalFinancingInput,
  type WorkingCapitalFinancingInvalid,
  type WorkingCapitalFinancingResult,
  calculateWorkingCapitalFinancing,
  workingCapitalFinancingClaimFigures,
  workingCapitalFinancingClaimText,
  workingCapitalFinancingClaimValues,
  workingCapitalFinancingFactsText,
  workingCapitalFinancingFieldIssues,
  workingCapitalFinancingFields,
  workingCapitalFinancingMethodText,
  workingCapitalFinancingTeaching,
} from "@erp/core/contracts/working-capital-financing";
export { workingCapitalFinancingInputSchema } from "@erp/core/contracts/working-capital-financing-schema";

/**
 * The whitelist (D1341): exactly four keys. Long-term sources, each point's five shown values and
 * the claims; the six inputs are only in `input`.
 */
export interface WorkingCapitalFinancingContextResult {
  readonly longTermSources: string;
  readonly trough: WorkingCapitalFinancingPointFigures;
  readonly peak: WorkingCapitalFinancingPointFigures;
  readonly claims: WorkingCapitalFinancingClaims;
}

const pointFigures = (
  point: WorkingCapitalFinancingPointFigures,
): WorkingCapitalFinancingPointFigures => ({
  operatingCurrentAssets: point.operatingCurrentAssets,
  totalAssets: point.totalAssets,
  temporaryDebt: point.temporaryDebt,
  idleFunds: point.idleFunds,
  ratio: point.ratio,
});

/** The figures the model may see, in the whitelist's order. */
export function workingCapitalFinancingContextResult(
  figures: WorkingCapitalFinancingFigures,
): WorkingCapitalFinancingContextResult {
  const { claims } = figures;
  return {
    longTermSources: figures.longTermSources,
    trough: pointFigures(figures.trough),
    peak: pointFigures(figures.peak),
    claims: { strategy: claims.strategy, peakBorrowing: claims.peakBorrowing },
  };
}
