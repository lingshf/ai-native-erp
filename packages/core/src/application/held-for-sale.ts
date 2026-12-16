// FAMA-64 (D1256): the server side of FA-33 uses the browser's calculation unchanged. Its claims
// are decided once, inside the calculation, by `heldForSaleClaims` in the contracts layer; the
// context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/held-for-sale.ts) and the demo answer (infra demo-ai-held-for-sale.ts)
// only read it, with the words of -claim-text.ts.
import type { HeldForSaleClaims, HeldForSaleFigures } from "@erp/core/contracts/held-for-sale";

export {
  calculateHeldForSale,
  type HeldForSaleClaims,
  type HeldForSaleFigures,
  type HeldForSaleInput,
  type HeldForSaleInvalid,
  type HeldForSaleResult,
  heldForSaleClaimFigures,
  heldForSaleClaimText,
  heldForSaleClaimValues,
  heldForSaleFieldIssues,
  heldForSalePrinciple,
} from "@erp/core/contracts/held-for-sale";
export { heldForSaleInputSchema } from "@erp/core/contracts/held-for-sale-schema";

/** The whitelist (D1256): exactly eleven keys, the claims exactly two; no status, no D1. */
export interface HeldForSaleContextResult {
  readonly bookValue: string;
  readonly classificationNet: string;
  readonly classificationImpairment: string;
  readonly carryingAmountAfterClassification: string;
  readonly closingNet: string;
  readonly closingImpairment: string;
  readonly reversal: string;
  readonly unrecognisedIncrease: string;
  readonly closingCarryingAmount: string;
  readonly impairmentAllowance: string;
  readonly claims: HeldForSaleClaims;
}

/** The figures the model may see, in the whitelist's order. */
export function heldForSaleContextResult(figures: HeldForSaleFigures): HeldForSaleContextResult {
  const { claims } = figures;
  return {
    bookValue: figures.bookValue,
    classificationNet: figures.classificationNet,
    classificationImpairment: figures.classificationImpairment,
    carryingAmountAfterClassification: figures.carryingAmountAfterClassification,
    closingNet: figures.closingNet,
    closingImpairment: figures.closingImpairment,
    reversal: figures.reversal,
    unrecognisedIncrease: figures.unrecognisedIncrease,
    closingCarryingAmount: figures.closingCarryingAmount,
    impairmentAllowance: figures.impairmentAllowance,
    claims: { classification: claims.classification, remeasurement: claims.remeasurement },
  };
}
