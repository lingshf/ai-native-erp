// FAMA-35 (D1068): the server side of FA-17 uses the browser's calculation unchanged.
export {
  calculateFairValueInvestment,
  type FairValueInvestmentContextResult,
  type FairValueInvestmentInputs,
  type FairValueInvestmentResult,
  fairValueInvestmentContextResult,
} from "@erp/core/contracts/fair-value-investment";
export { fairValueInvestmentInputSchema } from "@erp/core/contracts/fair-value-investment-schema";
