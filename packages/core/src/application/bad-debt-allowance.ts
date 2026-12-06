// FAMA-18 (D944): the server side of FA-7 uses the browser's calculation unchanged.
export {
  badDebtAllowanceInputSchema,
  calculateBadDebtAllowance,
  type BadDebtAllowanceInputs,
  type BadDebtAllowanceResult,
} from "@erp/core/contracts/bad-debt-allowance";
