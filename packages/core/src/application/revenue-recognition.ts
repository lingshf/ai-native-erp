// FAMA-41 (D1103): the server side of FA-21 uses the browser's calculation unchanged.
export {
  calculateRevenueRecognition,
  type RevenueRecognitionFigures,
  type RevenueRecognitionInput,
  type RevenueRecognitionResult,
} from "@erp/core/contracts/revenue-recognition";
export { revenueRecognitionInputSchema } from "@erp/core/contracts/revenue-recognition-schema";
