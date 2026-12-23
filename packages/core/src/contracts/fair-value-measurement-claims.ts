import type { FairValueMeasurementPrincipalMarket } from "./fair-value-measurement-fields.ts";

// FAMA-82 (D1321 ⑤, S63 rules 23, 27 and 31): the one place FA-40's claim is decided. The
// calculation (fair-value-measurement-calc.ts) calls it once and puts the answer in
// `result.claims`; the page, the demo answer and the Copilot instruction only read it. With a
// principal market the claim compares the two nets (a tie counts as `principal`); without one it
// compares the two prices less transport (a tie counts as `mostAdvantageous`). All four are
// reachable.

/** The claim's values. */
export const fairValueMeasurementClaimValues = {
  basis: [
    "principal",
    "principalOverAdvantageous",
    "mostAdvantageous",
    "mostAdvantageousNotHighest",
  ],
} as const;
export type FairValueMeasurementBasis = (typeof fairValueMeasurementClaimValues)["basis"][number];

/** What may be said about one result: why the market used was chosen and how it compares. */
export interface FairValueMeasurementClaims {
  readonly basis: FairValueMeasurementBasis;
}

/** One market's two derived amounts in cents. */
export interface FairValueMeasurementMarketAmounts {
  /** N = P − T − C. */
  readonly net: bigint;
  /** F = P − C. */
  readonly priceLessTransport: bigint;
}

/** S63 rule 27: FA-40's only claim gate, in cents, for the market used and the other market. */
export function fairValueMeasurementClaims(
  principalMarket: FairValueMeasurementPrincipalMarket,
  used: FairValueMeasurementMarketAmounts,
  other: FairValueMeasurementMarketAmounts,
): FairValueMeasurementClaims {
  if (principalMarket !== "none")
    return { basis: used.net >= other.net ? "principal" : "principalOverAdvantageous" };
  return {
    basis:
      used.priceLessTransport >= other.priceLessTransport
        ? "mostAdvantageous"
        : "mostAdvantageousNotHighest",
  };
}
