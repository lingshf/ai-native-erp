// FAMA-36 (D1070): the server side of FA-18 uses the browser's calculation unchanged.
export {
  calculateExpectedCreditLoss,
  type ExpectedCreditLossContextResult,
  type ExpectedCreditLossInputs,
  type ExpectedCreditLossResult,
  expectedCreditLossContextResult,
} from "@erp/core/contracts/expected-credit-loss";
export { expectedCreditLossInputSchema } from "@erp/core/contracts/expected-credit-loss-schema";
