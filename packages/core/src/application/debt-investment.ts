// FAMA-33 (D1055): the server side of FA-15 uses the browser's calculation unchanged.
export {
  calculateDebtInvestment,
  type DebtInvestmentContextResult,
  type DebtInvestmentInputs,
  type DebtInvestmentResult,
  debtInvestmentContextResult,
} from "@erp/core/contracts/debt-investment";
export { debtInvestmentInputSchema } from "@erp/core/contracts/debt-investment-schema";
