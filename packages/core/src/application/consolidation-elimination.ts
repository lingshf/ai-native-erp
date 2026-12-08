// FAMA-31 (D1046): the server side of FA-13 uses the browser's calculation unchanged.
export {
  calculateConsolidationElimination,
  type ConsolidationEliminationInputs,
  type ConsolidationEliminationResult,
} from "@erp/core/contracts/consolidation-elimination";
export { consolidationEliminationInputSchema } from "@erp/core/contracts/consolidation-elimination-schema";
