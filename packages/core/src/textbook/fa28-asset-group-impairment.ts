// FA-28 (FAMA-55, D1192): an asset group impairment test with goodwill. A production line holds
// machines A, B and C carried at 1,000,000.00, 1,500,000.00 and 2,500,000.00, with goodwill of
// 600,000.00. The group's fair value less costs of disposal is 3,800,000.00 and its value in use
// 4,000,000.00; only B's own net fair value, 1,400,000.00, is known. The recoverable amount is
// 4,000,000.00, the shortfall 5,600,000 − 4,000,000 = 1,600,000.00: goodwill takes 600,000.00,
// and of the 1,000,000.00 left B's share 300,000.00 exceeds the 100,000.00 it can bear, so round
// 2 shares 900,000.00 between A and C at 1 : 2.5 (257,142.86 and 642,857.14). Own data in the
// style of textbook examples (CPA 会计's asset impairment chapter); every expected value is a
// hand-calculated constant checked by an exact-fraction script, never computed by the system
// under test (D841).
import type {
  AssetGroupImpairmentExpectation,
  AssetGroupImpairmentSampleClaims,
  AssetGroupImpairmentSampleInputs,
  AssetGroupImpairmentScenario,
  AssetGroupSampleAsset,
} from "./asset-group-impairment-types.ts";

/** An asset; its net fair value is left empty unless given. */
export const fa28Asset = (
  carrying: string,
  netFairValue: string | null = null,
): AssetGroupSampleAsset => ({ carrying, netFairValue });

export const fa28Inputs = {
  goodwill: "600000.00",
  groupNetFairValue: "3800000.00",
  valueInUse: "4000000.00",
  assets: [fa28Asset("1000000.00"), fa28Asset("1500000.00", "1400000.00"), fa28Asset("2500000.00")],
} as const satisfies AssetGroupImpairmentSampleInputs;

/** The sample with some fields changed; the contrasts and the tests change only what they say. */
export const withFa28 = (
  change: Partial<AssetGroupImpairmentSampleInputs>,
): AssetGroupImpairmentSampleInputs => ({ ...fa28Inputs, ...change });

/** A result from its summary, each asset's loss, the rounds and the claims. */
export const fa28Expectation = (
  summary: Omit<AssetGroupImpairmentExpectation, "losses" | "rounds" | "claims">,
  losses: readonly string[],
  rounds: number,
  claims: AssetGroupImpairmentSampleClaims,
): AssetGroupImpairmentExpectation => ({ ...summary, losses, rounds, claims });

export const fa28AssetGroupImpairment: AssetGroupImpairmentScenario = {
  id: "FA-28",
  title: "资产组减值与商誉 / Asset group impairment and goodwill",
  source: "自编，仿教材例题风格",
  references: [{ book: "cpa-kuaiji", chapters: ["资产减值"] }],
  inputs: fa28Inputs,
  expected: fa28Expectation(
    {
      recoverable: "4000000.00",
      groupCarrying: "5600000.00",
      loss: "1600000.00",
      goodwillLoss: "600000.00",
      assetLossTotal: "1000000.00",
      unallocated: "0.00",
    },
    ["257142.86", "100000.00", "642857.14"],
    2,
    {
      basis: "valueInUse",
      impairment: "some",
      goodwill: "full",
      floor: "some",
      cappedCount: 1,
      unallocated: "none",
    },
  ),
};

/** Case 15's wire inputs: one field error each; k's own errors are the page's form. */
export const fa28FieldErrors = {
  noCarrying: withFa28({ assets: [fa28Asset("0"), ...fa28Inputs.assets.slice(1)] }),
  emptyCarrying: withFa28({ assets: [fa28Asset(""), ...fa28Inputs.assets.slice(1)] }),
  threePlaces: withFa28({ assets: [fa28Asset("1000000", "1.234"), ...fa28Inputs.assets.slice(1)] }),
  noValueInUse: withFa28({ valueInUse: "" }),
  negativeGoodwill: withFa28({ goodwill: "-1" }),
} as const satisfies Record<string, AssetGroupImpairmentSampleInputs>;
