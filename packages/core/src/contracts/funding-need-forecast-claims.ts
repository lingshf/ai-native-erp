// FAMA-70 (D1278 ④, S63 rules 23, 27 and 31): the one place MA-29's claims are decided. The
// calculation (funding-need-forecast-calc.ts) calls it once and puts the answer in
// `result.claims`; the page, the demo answer and the Copilot instruction only read it. Eight of
// the nine branches are reachable: unchanged sales leave no financing need, so E = −F − RE ≤ 0.

/** Each claim's values. */
export const fundingNeedForecastClaimValues = {
  sales: ["increase", "decrease", "unchanged"],
  financing: ["need", "surplus", "none"],
} as const;
type Values = typeof fundingNeedForecastClaimValues;
export type FundingNeedForecastSales = Values["sales"][number];
export type FundingNeedForecastFinancing = Values["financing"][number];

/** What may be said about one result: which way sales move, and whether to raise funds. */
export interface FundingNeedForecastClaims {
  readonly sales: FundingNeedForecastSales;
  readonly financing: FundingNeedForecastFinancing;
}

/** The exact facts the claims rest on, in cents. */
export interface FundingNeedForecastExact {
  /** ΔS = S1 − S0. */
  readonly salesChange: bigint;
  /** E = N − F − RE. */
  readonly externalFinancing: bigint;
}

function bySign<T>(value: bigint, positive: T, negative: T, zero: T): T {
  if (value > 0n) return positive;
  return value < 0n ? negative : zero;
}

/** S63 rule 27: MA-29's only claim gate. */
export function fundingNeedForecastClaims(
  exact: FundingNeedForecastExact,
): FundingNeedForecastClaims {
  return {
    sales: bySign(exact.salesChange, "increase", "decrease", "unchanged"),
    financing: bySign(exact.externalFinancing, "need", "surplus", "none"),
  };
}
