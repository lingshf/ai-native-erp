// FAMA-73 (D1299 ⑤, S63 rules 23, 27 and 31): the one place MA-32's claims are decided. The
// calculation (enterprise-valuation-calc.ts) calls it once and puts the answer in
// `result.claims`; the page, the demo answer and the Copilot instruction only read it. All four
// cells are reachable.

/** Each claim's values. */
export const enterpriseValuationClaimValues = {
  terminal: ["dominant", "notDominant"],
  equity: ["positive", "nonPositive"],
} as const;
type Values = typeof enterpriseValuationClaimValues;
export type EnterpriseValuationTerminal = Values["terminal"][number];
export type EnterpriseValuationEquity = Values["equity"][number];

/** What may be said about one result: where the value comes from, and whether equity has any. */
export interface EnterpriseValuationClaims {
  readonly terminal: EnterpriseValuationTerminal;
  readonly equity: EnterpriseValuationEquity;
}

/** The rounded figures the claims rest on, in cents. */
export interface EnterpriseValuationExact {
  /** PVF, signed. */
  readonly forecastPresentValue: bigint;
  /** PVTV. */
  readonly terminalPresentValue: bigint;
  /** Q, signed. */
  readonly equityValue: bigint;
}

/** S63 rule 27: MA-32's only claim gate; PVTV = PVF is not dominant, Q = 0 is not positive. */
export function enterpriseValuationClaims(
  exact: EnterpriseValuationExact,
): EnterpriseValuationClaims {
  return {
    terminal:
      exact.terminalPresentValue > exact.forecastPresentValue ? "dominant" : "notDominant",
    equity: exact.equityValue > 0n ? "positive" : "nonPositive",
  };
}
