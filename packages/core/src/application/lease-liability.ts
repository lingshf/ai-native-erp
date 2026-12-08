// FAMA-32 (D1047): the server side of FA-14 uses the browser's calculation unchanged.
export {
  calculateLeaseLiability,
  leaseLiabilityContextResult,
  type LeaseLiabilityContextResult,
  type LeaseLiabilityInputs,
  type LeaseLiabilityResult,
} from "@erp/core/contracts/lease-liability";
export { leaseLiabilityInputSchema } from "@erp/core/contracts/lease-liability-schema";
