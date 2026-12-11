// FAMA-13 (D904): the server side of MA-6 uses the browser's calculation unchanged.
export {
  CAPITAL_BUDGET_MAX_YEARS,
  calculateCapitalBudget,
  capitalBudgetClaims,
  type CapitalBudgetClaims,
  capitalBudgetInputSchema,
  type CapitalBudgetInputs,
  type CapitalBudgetResult,
} from "@erp/core/contracts/capital-budgeting";
