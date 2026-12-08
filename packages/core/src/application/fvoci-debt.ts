// FAMA-34 (D1059): the server side of FA-16 uses the browser's calculation unchanged.
export {
  calculateFvociDebt,
  type FvociDebtContextResult,
  type FvociDebtInputs,
  type FvociDebtResult,
  fvociDebtContextResult,
} from "@erp/core/contracts/fvoci-debt";
export { fvociDebtInputSchema } from "@erp/core/contracts/fvoci-debt-schema";
