// FAMA-85 (D1327): the server side of MA-39 uses the browser's calculation unchanged. Its claims
// are decided once, inside the calculation, by `convertibleBondClaims` in the contracts layer; the
// context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/convertible-bond.ts) and the demo answer (infra
// demo-ai-convertible-bond.ts) only read it, with the words of -claim-text.ts.
import type {
  ConvertibleBondClaims,
  ConvertibleBondFinancingFigures,
  ConvertibleBondResultKey,
} from "@erp/core/contracts/convertible-bond";

export {
  type ConvertibleBondClaimFigures,
  type ConvertibleBondClaims,
  type ConvertibleBondFinancingFigures,
  type ConvertibleBondFinancingInput,
  type ConvertibleBondFinancingInvalid,
  type ConvertibleBondFinancingResult,
  calculateConvertibleBondFinancing,
  convertibleBondClaimFigures,
  convertibleBondClaimText,
  convertibleBondClaimValues,
  convertibleBondFieldIssues,
  convertibleBondFieldText,
  convertibleBondFields,
  convertibleBondResultKeys,
  convertibleBondTeaching,
} from "@erp/core/contracts/convertible-bond";
export { convertibleBondInputSchema } from "@erp/core/contracts/convertible-bond-schema";

/** The whitelist (D1327): exactly the seven call-year figures and the two claims; no table. */
export type ConvertibleBondContextResult = Readonly<Record<ConvertibleBondResultKey, string>> & {
  readonly claims: ConvertibleBondClaims;
};

/** The figures the model may see, in the whitelist's order. */
export function convertibleBondContextResult(
  figures: ConvertibleBondFinancingFigures,
): ConvertibleBondContextResult {
  return {
    coupon: figures.coupon,
    straightValueAtCall: figures.straightValueAtCall,
    conversionValueAtCall: figures.conversionValueAtCall,
    floorValueAtCall: figures.floorValueAtCall,
    investorReceives: figures.investorReceives,
    preTaxCost: figures.preTaxCost,
    preTaxEquityCost: figures.preTaxEquityCost,
    claims: { conversion: figures.claims.conversion, range: figures.claims.range },
  };
}
