// FAMA-57 (D1213): the server side of MA-24 uses the browser's calculation unchanged. Its claims
// are decided once, inside the calculation, by `economicValueAddedClaims` in the contracts layer;
// the context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/economic-value-added.ts) and the demo answer (infra
// demo-ai-economic-value-added.ts) only read it, with the words of -claim-text.ts.
import type {
  EconomicValueAddedClaims,
  EconomicValueAddedFigures,
} from "@erp/core/contracts/economic-value-added";

export {
  type EconomicValueAddedClaims,
  type EconomicValueAddedFigures,
  type EconomicValueAddedInput,
  type EconomicValueAddedResult,
  calculateEconomicValueAdded,
  economicValueAddedClaimFigures,
  economicValueAddedClaimText,
  economicValueAddedClaimValues,
  economicValueAddedFieldIssues,
  economicValueAddedPrinciple,
} from "@erp/core/contracts/economic-value-added";
export { economicValueAddedInputSchema } from "@erp/core/contracts/economic-value-added-schema";

/** The whitelist (D1213 ④): exactly seven keys, the two claims included; no status. */
export interface EconomicValueAddedContextResult {
  readonly adjustment: string;
  readonly nopat: string;
  readonly capital: string;
  readonly charge: string;
  readonly eva: string;
  readonly roic: string | null;
  readonly claims: EconomicValueAddedClaims;
}

/** The figures the model may see, in the whitelist's order. */
export function economicValueAddedContextResult(
  figures: EconomicValueAddedFigures,
): EconomicValueAddedContextResult {
  return {
    adjustment: figures.adjustment,
    nopat: figures.nopat,
    capital: figures.capital,
    charge: figures.charge,
    eva: figures.eva,
    roic: figures.roic,
    claims: { value: figures.claims.value, profit: figures.claims.profit },
  };
}
