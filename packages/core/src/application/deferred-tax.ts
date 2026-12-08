// FAMA-28 (D1025): the server side of FA-11 uses the browser's calculation unchanged.
export {
  calculateDeferredTax,
  type DeferredTaxInputs,
  type DeferredTaxResult,
} from "@erp/core/contracts/deferred-tax";
export { deferredTaxInputSchema } from "@erp/core/contracts/deferred-tax-schema";
