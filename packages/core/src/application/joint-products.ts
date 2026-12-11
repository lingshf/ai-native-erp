// FAMA-44 (D1130): the server side of MA-18 uses the browser's calculation unchanged.
export {
  calculateJointProducts,
  type JointProductsFigures,
  type JointProductsInput,
  type JointProductsResult,
} from "@erp/core/contracts/joint-products";
export { jointProductsInputSchema } from "@erp/core/contracts/joint-products-schema";
