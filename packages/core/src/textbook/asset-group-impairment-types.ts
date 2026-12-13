// FA-28 (FAMA-55, D1192): the asset group impairment sample shape. Amounts are decimal strings
// with two places; null is a net fair value that cannot be measured. The textbook layer cannot
// import contracts, so these mirror contracts/asset-group-impairment.ts, -calc.ts and -claims.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** One asset on the wire: its carrying amount and fair value less costs of disposal. */
export interface AssetGroupSampleAsset {
  readonly carrying: string;
  readonly netFairValue: string | null;
}
/** The wire input; k is the number of assets. */
export interface AssetGroupImpairmentSampleInputs {
  readonly goodwill: string;
  readonly groupNetFairValue: string | null;
  readonly valueInUse: string;
  readonly assets: readonly AssetGroupSampleAsset[];
}

/** The six claim keys, in the result's order (D1192). */
export interface AssetGroupImpairmentSampleClaims {
  readonly basis: "fairValue" | "valueInUse" | "equal" | "valueInUseOnly";
  readonly impairment: "none" | "some";
  readonly goodwill: "absent" | "untouched" | "partial" | "full";
  readonly floor: "none" | "some";
  readonly cappedCount: number;
  readonly unallocated: "none" | "some";
}

/** The hand-calculated facts of a result: the summary, each asset's loss, the rounds, the claims. */
export interface AssetGroupImpairmentExpectation {
  readonly recoverable: string;
  readonly groupCarrying: string;
  readonly loss: string;
  readonly goodwillLoss: string;
  readonly assetLossTotal: string;
  readonly unallocated: string;
  readonly losses: readonly string[];
  readonly rounds: number;
  readonly claims: AssetGroupImpairmentSampleClaims;
}
export interface AssetGroupImpairmentContrast {
  readonly inputs: AssetGroupImpairmentSampleInputs;
  readonly expected: AssetGroupImpairmentExpectation;
}
export interface AssetGroupImpairmentScenario extends AssetGroupImpairmentContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}
