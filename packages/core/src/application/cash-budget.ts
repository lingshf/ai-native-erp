// FAMA-47 (D1136): the server side of MA-19 uses the browser's calculation unchanged, and
// `cashBudgetClaims` is the one place its claims are decided (S60 rule 23). AUDIT-02 (D1144) moved
// it to the contract so the page reads it too; the Copilot instruction
// (ai-interpret-scopes/cash-budget.ts) and the demo answer (infra demo-ai-cash-budget.ts) still
// import it here and never read the figures directly to choose what they may say.
// AUDIT-09 (D1155): `cashBudgetAnswerClaims` decides only what those two say about interest.
export {
  type CashBudgetAnswerClaims,
  type CashBudgetClaims,
  type CashBudgetContextResult,
  type CashBudgetFigures,
  type CashBudgetInput,
  type CashBudgetResult,
  calculateCashBudget,
  cashBudgetAnswerClaims,
  cashBudgetClaims,
} from "@erp/core/contracts/cash-budget";
export { cashBudgetInputSchema } from "@erp/core/contracts/cash-budget-schema";
