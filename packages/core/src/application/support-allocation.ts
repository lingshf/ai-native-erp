// FAMA-42 (D1120): the server side of MA-17 uses the browser's calculation unchanged.
export {
  calculateSupportAllocation,
  type SupportAllocationFigures,
  type SupportAllocationInput,
  type SupportAllocationResult,
} from "@erp/core/contracts/support-allocation";
export { supportAllocationInputSchema } from "@erp/core/contracts/support-allocation-schema";
