// FAMA-15 (D923): the server side of MA-7 uses the browser's calculation unchanged.
export {
  ACTIVITY_COSTING_MAX_ROWS,
  activityCostingExtremes,
  activityCostingInputSchema,
  calculateActivityCosting,
  type ActivityCostingInputs,
  type ActivityCostingResult,
} from "@erp/core/contracts/activity-costing";
