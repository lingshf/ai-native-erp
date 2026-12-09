// FAMA-37 (D1077): the server side of FA-19 uses the browser's calculation unchanged.
export {
  type BondPayableContextResult,
  type BondPayableInputs,
  type BondPayableResult,
  bondPayableContextResult,
  calculateBondPayable,
} from "@erp/core/contracts/bond-payable";
export { bondPayableInputSchema } from "@erp/core/contracts/bond-payable-schema";
