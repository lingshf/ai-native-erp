// FAMA-43 (D1129): the server side of FA-22 uses the browser's calculation unchanged.
export {
  calculateIntangibleAsset,
  type IntangibleAssetFigures,
  type IntangibleAssetInput,
  type IntangibleAssetResult,
} from "@erp/core/contracts/intangible-asset";
export { intangibleAssetInputSchema } from "@erp/core/contracts/intangible-asset-schema";
