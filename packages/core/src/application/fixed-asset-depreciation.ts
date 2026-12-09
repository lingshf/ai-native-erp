// FAMA-38 (D1086): the server side of FA-20 uses the browser's calculation unchanged.
export {
  calculateFixedAssetDepreciation,
  type FixedAssetDepreciationContextResult,
  type FixedAssetDepreciationInputs,
  type FixedAssetDepreciationResult,
  fixedAssetDepreciationContextResult,
} from "@erp/core/contracts/fixed-asset-depreciation";
export { fixedAssetDepreciationInputSchema } from "@erp/core/contracts/fixed-asset-depreciation-schema";
