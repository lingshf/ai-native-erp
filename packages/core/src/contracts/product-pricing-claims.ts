// FAMA-76 (D1310 ⑤, S63 rules 23, 27 and 31): the one place MA-33's claims are decided. The
// calculation (product-pricing-calc.ts) calls it once and puts the answer in `result.claims`;
// the page, the demo answer and the Copilot instruction only read it. All four cells are
// reachable; equality reads as "not above" on both claims.

/** Each claim's values. */
export const productPricingClaimValues = {
  gap: ["aboveTarget", "withinTarget"],
  fullPrice: ["aboveMarket", "notAboveMarket"],
} as const;
type Values = typeof productPricingClaimValues;
export type ProductPricingGap = Values["gap"][number];
export type ProductPricingFullPrice = Values["fullPrice"][number];

/** What may be said about one result: the cost against the target, the price against the market. */
export interface ProductPricingClaims {
  readonly gap: ProductPricingGap;
  readonly fullPrice: ProductPricingFullPrice;
}

/** The rounded figures the claims rest on, in cents. */
export interface ProductPricingExact {
  /** gap = UMC − TC, signed. */
  readonly costGap: bigint;
  /** P1. */
  readonly fullCostPlusPrice: bigint;
  /** TP, the input. */
  readonly targetPrice: bigint;
}

/** S63 rule 27: MA-33's only claim gate; gap = 0 is within target, P1 = TP is not above it. */
export function productPricingClaims(exact: ProductPricingExact): ProductPricingClaims {
  return {
    gap: exact.costGap > 0n ? "aboveTarget" : "withinTarget",
    fullPrice: exact.fullCostPlusPrice > exact.targetPrice ? "aboveMarket" : "notAboveMarket",
  };
}
