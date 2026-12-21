// FAMA-77 (D1311 ⑤, S63 rules 23, 27 and 31): the one place MA-34's claims are decided. The
// calculation (lease-or-buy-calc.ts) calls it once and puts the answer in `result.claims`; the
// page, the demo answer and the Copilot instruction only read it. All four cells are reachable;
// zero reads as "not" on both claims.

/** Each claim's values. */
export const leaseOrBuyClaimValues = {
  decision: ["leaseBetter", "leaseNotBetter"],
  residualTax: ["gainTaxed", "noGainTax"],
} as const;
type Values = typeof leaseOrBuyClaimValues;
export type LeaseOrBuyDecision = Values["decision"][number];
export type LeaseOrBuyResidualTax = Values["residualTax"][number];

/** What may be said about one result: which way is cheaper, and whether the residual is taxed. */
export interface LeaseOrBuyClaims {
  readonly decision: LeaseOrBuyDecision;
  readonly residualTax: LeaseOrBuyResidualTax;
}

/** The rounded figures the claims rest on, in cents. */
export interface LeaseOrBuyExact {
  /** NAL = PC − PVL, signed. */
  readonly netAdvantageOfLeasing: bigint;
  /** G = R − BV, signed. */
  readonly disposalGain: bigint;
}

/** S63 rule 27: MA-34's only claim gate; NAL = 0 is not better, G = 0 is not taxed. */
export function leaseOrBuyClaims(exact: LeaseOrBuyExact): LeaseOrBuyClaims {
  return {
    decision: exact.netAdvantageOfLeasing > 0n ? "leaseBetter" : "leaseNotBetter",
    residualTax: exact.disposalGain > 0n ? "gainTaxed" : "noGainTax",
  };
}
