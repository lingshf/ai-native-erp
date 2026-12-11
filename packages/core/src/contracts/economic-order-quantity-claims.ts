import type { EconomicOrderQuantityFacts } from "./economic-order-quantity-calc.ts";

// FAMA-49 (D1142 ⑤, S61 rules 23 and 27): the one place MA-20's claims are decided. The page's
// notes, the demo answer, its teaching principles and the Copilot instruction all read this, and
// it reads only the exact facts, never the rounded figures (case 9's ordering and holding costs
// show equal but are not). Claims never allowed: safety stock changing Q, a bigger order always
// costing less, a custom quantity costing less than Q, ordering always equalling holding.

/** What may be said about one result; each is true only when its fact holds. */
export interface EconomicOrderQuantityClaims {
  /** "At Q the ordering cost equals the holding cost." */
  readonly costsBalanced: boolean;
  /** "Q* is not whole, so the two neighbouring whole quantities are compared." */
  readonly comparesNeighbours: boolean;
  /** "The two neighbours cost the same; the smaller is taken." */
  readonly tieTakesSmaller: boolean;
  /** "The formula gives less than one unit, so one unit is ordered." */
  readonly ordersOne: boolean;
  /** "Safety stock adds its holding cost but does not change Q." */
  readonly safetyStockAddsCost: boolean;
  /** "The lead-time demand is not whole and is rounded up." */
  readonly leadDemandRoundedUp: boolean;
  /** "The custom quantity costs more a year." */
  readonly customCostsMore: boolean;
  /** "The custom quantity costs the same to the cent." */
  readonly customSameToTheCent: boolean;
}

/** S61 rule 27: the economic order quantity's only claim gate. */
export function economicOrderQuantityClaims(
  facts: EconomicOrderQuantityFacts,
): EconomicOrderQuantityClaims {
  return {
    costsBalanced: facts.costsBalanced,
    comparesNeighbours: facts.starFractional,
    tieTakesSmaller: facts.candidateTie,
    ordersOne: facts.belowOne,
    safetyStockAddsCost: facts.hasSafetyStock,
    leadDemandRoundedUp: facts.leadDemandRoundedUp,
    customCostsMore: facts.customComparison === "more",
    customSameToTheCent: facts.customComparison === "same",
  };
}
