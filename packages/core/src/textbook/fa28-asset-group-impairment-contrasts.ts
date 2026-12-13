// FA-28 (FAMA-55, D1192): the task book's contrasts 2–14, 16 and 17 (case 1 is the sample, case
// 15 the field errors beside it), every key by hand and checked by an exact-fraction script (D841,
// rule 34). Each is the counterexample to some claim value: no impairment (2, 14), goodwill
// partly or exactly written off (3, 4), no asset capped (5, 12, 13), all capped with a remainder
// (6, 8, 11, 16, 17), no goodwill (7, 8, 10–12, 14, 17), each basis (9a–9c), three rounds (10),
// a rounding cent (12) and the widest amounts (13).
import {
  fa28Asset as asset,
  fa28Expectation as expected,
  fa28Inputs,
  withFa28,
} from "./fa28-asset-group-impairment.ts";
import type {
  AssetGroupImpairmentContrast,
  AssetGroupImpairmentSampleClaims as Claims,
} from "./asset-group-impairment-types.ts";

const times = <T>(count: number, value: T): T[] => Array.from({ length: count }, () => value);
const wide = "999999999.99";
const nil = times(3, "0.00");
const sampleLosses = ["257142.86", "100000.00", "642857.14"];

/** The summary in the result's order: RA, GCA, L, goodwill's loss, the assets' loss and N. */
const summary = (
  recoverable: string,
  groupCarrying: string,
  loss: string,
  goodwillLoss: string,
  assetLossTotal: string,
  unallocated = "0.00",
) => ({ recoverable, groupCarrying, loss, goodwillLoss, assetLossTotal, unallocated });
const sampleSummary = summary("4000000.00", "5600000.00", "1600000.00", "600000.00", "1000000.00");

/** The claims in the result's key order, whatever order `rest` was spread in. */
const claims = (
  basis: Claims["basis"],
  { impairment, goodwill, floor, cappedCount }: Omit<Claims, "basis" | "unallocated">,
  unallocated: Claims["unallocated"] = "none",
): Claims => ({ basis, impairment, goodwill, floor, cappedCount, unallocated });
/** The sample's own claims, its basis aside. */
const sampleClaims = {
  impairment: "some",
  goodwill: "full",
  floor: "some",
  cappedCount: 1,
} as const;
const unimpaired = { impairment: "none", floor: "none", cappedCount: 0 } as const;
const uncapped = { impairment: "some", floor: "none", cappedCount: 0 } as const;
const allCapped = { impairment: "some", floor: "some", cappedCount: 3 } as const;
const noGoodwill = { ...sampleClaims, goodwill: "absent" } as const;

/** No goodwill and no group fair value: three assets of 1,000,000.00 unless given. */
const bare = (valueInUse: string, assets = times(3, asset("1000000.00"))) => ({
  goodwill: "0",
  groupNetFairValue: null,
  valueInUse,
  assets,
});
const noFloors = fa28Inputs.assets.map(({ carrying }) => asset(carrying));
/** Case 6's floors: caps of 100,000, 100,000 and 200,000, all exceeded in round 1. */
const tightFloors = [
  asset("1000000.00", "900000.00"),
  asset("1500000.00", "1400000.00"),
  asset("2500000.00", "2300000.00"),
];
const cappedLosses = ["100000.00", "100000.00", "200000.00"];

export const fa28Contrasts = {
  // 2. Value in use 6,000,000.00 is not below the group's 5,600,000.00.
  noImpairment: {
    inputs: withFa28({ valueInUse: "6000000.00" }),
    expected: expected(
      summary("6000000.00", "5600000.00", "0.00", "0.00", "0.00"),
      nil,
      0,
      claims("valueInUse", { ...unimpaired, goodwill: "untouched" }),
    ),
  },
  // 3. A shortfall of 400,000.00 leaves 200,000.00 of goodwill and the assets untouched.
  partialGoodwill: {
    inputs: withFa28({ valueInUse: "5200000.00" }),
    expected: expected(
      summary("5200000.00", "5600000.00", "400000.00", "400000.00", "0.00"),
      nil,
      0,
      claims("valueInUse", { ...uncapped, goodwill: "partial" }),
    ),
  },
  // 4. A shortfall of 600,000.00 is exactly the goodwill.
  exactGoodwill: {
    inputs: withFa28({ valueInUse: "5000000.00" }),
    expected: expected(
      summary("5000000.00", "5600000.00", "600000.00", "600000.00", "0.00"),
      nil,
      0,
      claims("valueInUse", { ...uncapped, goodwill: "full" }),
    ),
  },
  // 5. Without B's floor 1,000,000.00 goes 2 : 3 : 5 in one round.
  noFloor: {
    inputs: withFa28({ assets: noFloors }),
    expected: expected(
      sampleSummary,
      ["200000.00", "300000.00", "500000.00"],
      1,
      claims("valueInUse", { ...uncapped, goodwill: "full" }),
    ),
  },
  // 6. Every share exceeds its cap: 600,000.00 is left unallocated.
  allCapped: {
    inputs: withFa28({ assets: tightFloors }),
    expected: expected(
      summary("4000000.00", "5600000.00", "1600000.00", "600000.00", "400000.00", "600000.00"),
      cappedLosses,
      1,
      claims("valueInUse", { ...allCapped, goodwill: "full" }, "some"),
    ),
  },
  // 7. No goodwill: the shortfall 1,000,000.00 is allocated as in the sample.
  noGoodwill: {
    inputs: withFa28({ goodwill: "0" }),
    expected: expected(
      summary("4000000.00", "5000000.00", "1000000.00", "0.00", "1000000.00"),
      sampleLosses,
      2,
      claims("valueInUse", noGoodwill),
    ),
  },
  // 8. No goodwill and case 6's floors: 600,000.00 unallocated.
  noGoodwillAllCapped: {
    inputs: withFa28({ goodwill: "0", assets: tightFloors }),
    expected: expected(
      summary("4000000.00", "5000000.00", "1000000.00", "0.00", "400000.00", "600000.00"),
      cappedLosses,
      1,
      claims("valueInUse", { ...allCapped, goodwill: "absent" }, "some"),
    ),
  },
  // 9a. Fair value 4,200,000.00 is higher: 800,000.00 for the assets, B capped, A and C 1 : 2.5.
  fairValue: {
    inputs: withFa28({ groupNetFairValue: "4200000.00" }),
    expected: expected(
      summary("4200000.00", "5600000.00", "1400000.00", "600000.00", "800000.00"),
      ["200000.00", "100000.00", "500000.00"],
      2,
      claims("fairValue", sampleClaims),
    ),
  },
  // 9b. Both group values are 4,000,000.00.
  equal: {
    inputs: withFa28({ groupNetFairValue: "4000000.00" }),
    expected: expected(sampleSummary, sampleLosses, 2, claims("equal", sampleClaims)),
  },
  // 9c. No group fair value: value in use alone.
  valueInUseOnly: {
    inputs: withFa28({ groupNetFairValue: null }),
    expected: expected(sampleSummary, sampleLosses, 2, claims("valueInUseOnly", sampleClaims)),
  },
  // 10. 900,000.00 over three equal assets: A capped in round 1, B in round 2, C takes 500,000.00.
  threeRounds: {
    inputs: bare("2100000.00", [
      asset("1000000.00", "900000.00"),
      asset("1000000.00", "700000.00"),
      asset("1000000.00"),
    ]),
    expected: expected(
      summary("2100000.00", "3000000.00", "900000.00", "0.00", "900000.00"),
      ["100000.00", "300000.00", "500000.00"],
      3,
      claims("valueInUseOnly", { ...noGoodwill, cappedCount: 2 }),
    ),
  },
  // 11. One asset bears 200,000.00 of 500,000.00; 300,000.00 is left unallocated.
  oneAssetCapped: {
    inputs: bare("500000.00", [asset("1000000.00", "800000.00")]),
    expected: expected(
      summary("500000.00", "1000000.00", "500000.00", "0.00", "200000.00", "300000.00"),
      ["200000.00"],
      1,
      claims("valueInUseOnly", noGoodwill, "some"),
    ),
  },
  // 12. One cent over three equal assets: cumulative rounding puts it on asset 2.
  roundingCent: {
    inputs: bare("2999999.99"),
    expected: expected(
      summary("2999999.99", "3000000.00", "0.01", "0.00", "0.01"),
      ["0.00", "0.01", "0.00"],
      1,
      claims("valueInUseOnly", { ...uncapped, goodwill: "absent" }),
    ),
  },
  // 13. The widest group: everything is written off, 5,999,999,999.94 in all.
  widest: {
    inputs: { ...bare("0.00", times(5, asset(wide))), goodwill: wide },
    expected: expected(
      summary("0.00", "5999999999.94", "5999999999.94", wide, "4999999999.95"),
      times(5, wide),
      1,
      claims("valueInUseOnly", { ...uncapped, goodwill: "full" }),
    ),
  },
  // 14. Value in use equals the group's 5,000,000.00.
  atRecoverable: {
    inputs: bare("5000000.00", noFloors),
    expected: expected(
      summary("5000000.00", "5000000.00", "0.00", "0.00", "0.00"),
      nil,
      0,
      claims("valueInUseOnly", { ...unimpaired, goodwill: "absent" }),
    ),
  },
  // 16. The review example: goodwill 10.00, the asset 20.00 down to its floor, 30.00 unallocated.
  review: {
    inputs: { ...bare("50.00", [asset("100.00", "80.00")]), goodwill: "10.00" },
    expected: expected(
      summary("50.00", "110.00", "60.00", "10.00", "20.00", "30.00"),
      ["20.00"],
      1,
      claims("valueInUseOnly", sampleClaims, "some"),
    ),
  },
  // 17. The floor 120.00 is above the carrying amount: nothing is borne or recognised.
  noRoom: {
    inputs: bare("50.00", [asset("100.00", "120.00")]),
    expected: expected(
      summary("50.00", "100.00", "50.00", "0.00", "0.00", "50.00"),
      ["0.00"],
      1,
      claims("valueInUseOnly", noGoodwill, "some"),
    ),
  },
} as const satisfies Record<string, AssetGroupImpairmentContrast>;
