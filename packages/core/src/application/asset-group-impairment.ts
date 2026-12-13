// FAMA-55 (D1192): the server side of FA-28 uses the browser's calculation unchanged. Its claims
// are decided once, inside the calculation, by `assetGroupImpairmentClaims` in the contracts
// layer; the context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/asset-group-impairment.ts) and the demo answer (infra
// demo-ai-asset-group-impairment.ts) only read it, with the words of -claim-text.ts.
import type {
  AssetGroupImpairmentClaims,
  AssetGroupImpairmentFigures,
} from "@erp/core/contracts/asset-group-impairment";

export {
  type AssetGroupImpairmentClaims,
  type AssetGroupImpairmentFigures,
  type AssetGroupImpairmentForm,
  type AssetGroupImpairmentInput,
  type AssetGroupImpairmentResult,
  type AssetGroupImpairmentRow,
  assetGroupImpairmentClaimFigures,
  assetGroupImpairmentClaimText,
  assetGroupImpairmentClaimValues,
  assetGroupImpairmentFieldIssues,
  assetGroupImpairmentForm,
  assetGroupImpairmentPrinciple,
  calculateAssetGroupImpairment,
} from "@erp/core/contracts/asset-group-impairment";
export { assetGroupImpairmentInputSchema } from "@erp/core/contracts/asset-group-impairment-schema";

/** The whitelist (D1192): exactly eight keys and the six claims; no per-asset table. */
export interface AssetGroupImpairmentContextResult {
  readonly recoverable: string;
  readonly groupCarrying: string;
  readonly loss: string;
  readonly goodwillLoss: string;
  readonly assetLossTotal: string;
  readonly unallocated: string;
  readonly assetCount: number;
  readonly claims: AssetGroupImpairmentClaims;
}

/** The figures the model may see, in the whitelist's order. */
export function assetGroupImpairmentContextResult(
  figures: AssetGroupImpairmentFigures,
): AssetGroupImpairmentContextResult {
  const { claims } = figures;
  return {
    recoverable: figures.recoverable,
    groupCarrying: figures.groupCarrying,
    loss: figures.loss,
    goodwillLoss: figures.goodwillLoss,
    assetLossTotal: figures.assetLossTotal,
    unallocated: figures.unallocated,
    assetCount: figures.assetCount,
    claims: {
      basis: claims.basis,
      impairment: claims.impairment,
      goodwill: claims.goodwill,
      floor: claims.floor,
      cappedCount: claims.cappedCount,
      unallocated: claims.unallocated,
    },
  };
}
