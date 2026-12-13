// FAMA-55 (D1192, S63 rules 23, 27 and 31): the one place FA-28's claims are decided. The
// calculation (asset-group-impairment-calc.ts) calls it once with its exact facts and puts the
// answer in `result.claims`; the page, the demo answer and the Copilot instruction only read it.

/** The calculation's exact facts in cents. They never leave the calculation. */
export interface AssetGroupImpairmentExact {
  readonly groupNetFairValue: bigint | null;
  readonly valueInUse: bigint;
  readonly goodwill: bigint;
  /** L, the shortfall before allocation. */
  readonly loss: bigint;
  /** Assets whose exact share exceeded what they can bear (a cap of 0 included). */
  readonly cappedCount: number;
  /** N, what no asset can bear. */
  readonly unallocated: bigint;
}

/** Each enum claim's values; the capped count is a plain number. */
export const assetGroupImpairmentClaimValues = {
  basis: ["fairValue", "valueInUse", "equal", "valueInUseOnly"],
  impairment: ["none", "some"],
  goodwill: ["absent", "untouched", "partial", "full"],
  floor: ["none", "some"],
  unallocated: ["none", "some"],
} as const;
type Values = typeof assetGroupImpairmentClaimValues;

/** What may be said about one result: five enum values and how many assets reached their limit. */
export interface AssetGroupImpairmentClaims {
  readonly basis: Values["basis"][number];
  readonly impairment: Values["impairment"][number];
  readonly goodwill: Values["goodwill"][number];
  readonly floor: Values["floor"][number];
  readonly cappedCount: number;
  readonly unallocated: Values["unallocated"][number];
}

function basisClaim(fair: bigint | null, value: bigint): AssetGroupImpairmentClaims["basis"] {
  if (fair === null) return "valueInUseOnly";
  if (fair === value) return "equal";
  return fair > value ? "fairValue" : "valueInUse";
}

function goodwillClaim(goodwill: bigint, loss: bigint): AssetGroupImpairmentClaims["goodwill"] {
  if (goodwill === 0n) return "absent";
  if (loss === 0n) return "untouched";
  return loss < goodwill ? "partial" : "full";
}

const someIf = (value: boolean) => (value ? "some" : "none");

/** S63 rule 27: FA-28's only claim gate, called once by the calculation. */
export function assetGroupImpairmentClaims(
  exact: AssetGroupImpairmentExact,
): AssetGroupImpairmentClaims {
  return {
    basis: basisClaim(exact.groupNetFairValue, exact.valueInUse),
    impairment: someIf(exact.loss > 0n),
    goodwill: goodwillClaim(exact.goodwill, exact.loss),
    floor: someIf(exact.cappedCount > 0),
    cappedCount: exact.cappedCount,
    unallocated: someIf(exact.unallocated > 0n),
  };
}
