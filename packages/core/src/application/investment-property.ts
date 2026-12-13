// FAMA-54 (D1183): the server side of FA-27 uses the browser's calculation unchanged. Its claims
// are decided once, inside the calculation, by `investmentPropertyClaims` in the contracts layer;
// the context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/investment-property.ts) and the demo answer (infra
// demo-ai-investment-property.ts) only read it, with the words of investment-property-claim-text.ts.
import type {
  InvestmentPropertyClaims,
  InvestmentPropertyEnd,
  InvestmentPropertyFigures,
  InvestmentPropertyTotals,
} from "@erp/core/contracts/investment-property";

export {
  type InvestmentPropertyClaims,
  type InvestmentPropertyEnd,
  type InvestmentPropertyFigures,
  type InvestmentPropertyForm,
  type InvestmentPropertyInput,
  type InvestmentPropertyResult,
  type InvestmentPropertyTotals,
  type InvestmentPropertyYear,
  calculateInvestmentProperty,
  investmentPropertyClaimFigures,
  investmentPropertyClaimText,
  investmentPropertyClaimValues,
  investmentPropertyFieldIssues,
  investmentPropertyForm,
  investmentPropertyModeNote,
} from "@erp/core/contracts/investment-property";
export { investmentPropertyInputSchema } from "@erp/core/contracts/investment-property-schema";

/** The whitelist (D1183 ④): m, the totals, the end and the claims; no schedule. */
export interface InvestmentPropertyContextResult {
  readonly years: number;
  readonly totals: InvestmentPropertyTotals;
  readonly end: InvestmentPropertyEnd;
  readonly claims: InvestmentPropertyClaims;
}

/** The figures the model may see, in the whitelist's order. */
export function investmentPropertyContextResult({
  years,
  totals,
  end,
  claims,
}: InvestmentPropertyFigures): InvestmentPropertyContextResult {
  return {
    years,
    totals: {
      costDepreciation: totals.costDepreciation,
      fairValueChange: totals.fairValueChange,
      difference: totals.difference,
    },
    end: { costCarrying: end.costCarrying, fairValue: end.fairValue },
    claims: {
      cumulative: claims.cumulative,
      fvLoss: claims.fvLoss,
      firstLossYear: claims.firstLossYear,
      lossYears: claims.lossYears,
    },
  };
}
