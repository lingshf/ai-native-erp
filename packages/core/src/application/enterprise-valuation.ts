// FAMA-73 (D1299): the server side of MA-32 uses the browser's calculation unchanged. Its claims
// are decided once, inside the calculation, by `enterpriseValuationClaims` in the contracts
// layer; the context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/enterprise-valuation.ts) and the demo answer (infra
// demo-ai-enterprise-valuation.ts) only read it, with the words of -claim-text.ts.
import type {
  EnterpriseValuationClaims,
  EnterpriseValuationFigures,
} from "@erp/core/contracts/enterprise-valuation";

export {
  calculateEnterpriseValuation,
  type EnterpriseValuationClaims,
  type EnterpriseValuationFigures,
  type EnterpriseValuationInput,
  type EnterpriseValuationInvalid,
  type EnterpriseValuationResult,
  enterpriseValuationClaimFigures,
  enterpriseValuationClaimText,
  enterpriseValuationClaimValues,
  enterpriseValuationFieldIssues,
  enterpriseValuationFieldText,
  enterpriseValuationTeaching,
} from "@erp/core/contracts/enterprise-valuation";
export { enterpriseValuationInputSchema } from "@erp/core/contracts/enterprise-valuation-schema";

/** The whitelist (D1299): exactly nine keys, the claims exactly two; no status. */
export interface EnterpriseValuationContextResult {
  readonly presentValue1: string;
  readonly presentValue2: string;
  readonly presentValue3: string;
  readonly forecastPresentValue: string;
  readonly terminalValue: string;
  readonly terminalPresentValue: string;
  readonly entityValue: string;
  readonly equityValue: string;
  readonly claims: EnterpriseValuationClaims;
}

/** The figures the model may see, in the whitelist's order. */
export function enterpriseValuationContextResult(
  figures: EnterpriseValuationFigures,
): EnterpriseValuationContextResult {
  const { claims } = figures;
  return {
    presentValue1: figures.presentValue1,
    presentValue2: figures.presentValue2,
    presentValue3: figures.presentValue3,
    forecastPresentValue: figures.forecastPresentValue,
    terminalValue: figures.terminalValue,
    terminalPresentValue: figures.terminalPresentValue,
    entityValue: figures.entityValue,
    equityValue: figures.equityValue,
    claims: { terminal: claims.terminal, equity: claims.equity },
  };
}
