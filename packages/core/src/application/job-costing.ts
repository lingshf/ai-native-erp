// FAMA-29 (D1031): the server side of MA-15 uses the browser's calculation unchanged.
export {
  calculateJobCosting,
  type JobCostingInputs,
  type JobCostingResult,
} from "@erp/core/contracts/job-costing";
export { jobCostingInputSchema } from "@erp/core/contracts/job-costing-schema";
