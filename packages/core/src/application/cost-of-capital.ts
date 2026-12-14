// FAMA-56 (D1195): the server side of MA-23 uses the browser's calculation unchanged. Its claims
// are decided once, inside the calculation, by `costOfCapitalClaims` in the contracts layer; the
// context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/cost-of-capital.ts) and the demo answer (infra demo-ai-cost-of-capital.ts)
// only read it, with the words of -claim-text.ts.
import type {
  CostOfCapitalClaims,
  CostOfCapitalFigures,
} from "@erp/core/contracts/cost-of-capital";

export {
  type CostOfCapitalClaims,
  type CostOfCapitalFigures,
  type CostOfCapitalInput,
  type CostOfCapitalResult,
  calculateCostOfCapital,
  costOfCapitalClaimFigures,
  costOfCapitalClaimText,
  costOfCapitalClaimValues,
  costOfCapitalEquityWeight,
  costOfCapitalFieldIssues,
  costOfCapitalPrinciple,
} from "@erp/core/contracts/cost-of-capital";
export { costOfCapitalInputSchema } from "@erp/core/contracts/cost-of-capital-schema";

/** The whitelist (D1195 ④): exactly eight keys, the two claims included; no equity weight. */
export interface CostOfCapitalContextResult {
  readonly afterTaxDebt: string;
  readonly equityCapm: string;
  readonly equityDdm: string;
  readonly debtWeight: string;
  readonly waccCapm: string;
  readonly waccDdm: string;
  readonly taxShield: string;
  readonly claims: CostOfCapitalClaims;
}

/** The figures the model may see, in the whitelist's order. */
export function costOfCapitalContextResult(
  figures: CostOfCapitalFigures,
): CostOfCapitalContextResult {
  return {
    afterTaxDebt: figures.afterTaxDebt,
    equityCapm: figures.equityCapm,
    equityDdm: figures.equityDdm,
    debtWeight: figures.debtWeight,
    waccCapm: figures.waccCapm,
    waccDdm: figures.waccDdm,
    taxShield: figures.taxShield,
    claims: { debt: figures.claims.debt, equityGap: figures.claims.equityGap },
  };
}
