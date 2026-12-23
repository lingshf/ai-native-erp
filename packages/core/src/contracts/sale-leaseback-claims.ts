// FAMA-88 (D1336, S63 rules 23, 27 and 31): the one place FA-43's two claims are decided. The
// calculation (sale-leaseback-calc.ts) calls it once and puts the answer in `result.claims`; the
// page, the demo answer and the Copilot instruction only read it. Ten combinations are reachable
// (the task book's witnesses): `notSale` only with `notSale`, the other nine only for a sale.

/** Each claim's values. */
export const saleLeasebackClaimValues = {
  pricing: ["aboveFair", "belowFair", "atFair", "notSale"],
  gainShare: ["mostRecognized", "mostDeferred", "even", "notSale"],
} as const;
export type SaleLeasebackPricing = (typeof saleLeasebackClaimValues)["pricing"][number];
export type SaleLeasebackGainShare = (typeof saleLeasebackClaimValues)["gainShare"][number];

/** What may be said about one result: the sale price against fair value, and the gain's split. */
export interface SaleLeasebackClaims {
  readonly pricing: SaleLeasebackPricing;
  readonly gainShare: SaleLeasebackGainShare;
}

/** A sale's figures the claims compare, in cents. */
export interface SaleLeasebackClaimCents {
  readonly price: bigint;
  readonly fairValue: bigint;
  /** M, the leaseback's present value at market terms. */
  readonly marketValue: bigint;
}

/**
 * S63 rule 27: FA-43's only claim gate, exact in cents. Without a sale (`sale` absent) both claims
 * are `notSale`. For a sale, a price above fair value is `aboveFair`, below it `belowFair`; the
 * leaseback under half of fair value (2M < FV) leaves most of the gain recognised, over half
 * (2M > FV) most of it deferred, and exactly half (2M = FV) is `even`.
 */
export function saleLeasebackClaims(sale?: SaleLeasebackClaimCents): SaleLeasebackClaims {
  if (!sale) return { pricing: "notSale", gainShare: "notSale" };
  const { price, fairValue, marketValue } = sale;
  const twice = 2n * marketValue;
  return {
    pricing: price > fairValue ? "aboveFair" : price < fairValue ? "belowFair" : "atFair",
    gainShare: twice < fairValue ? "mostRecognized" : twice > fairValue ? "mostDeferred" : "even",
  };
}
