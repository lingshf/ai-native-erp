// FAMA-62 (D1240 ⑥, S63 rules 23, 27 and 31): the one place FA-31's claims are decided. The
// calculation (nonmonetary-exchange-calc.ts) calls it once and puts the answer in
// `result.claims`; the page, the demo answer and the Copilot instruction only read it.

/** Each claim's values. */
export const nonmonetaryExchangeClaimValues = {
  basis: ["fairValue", "carryingAmount"],
  gainLoss: ["gain", "loss", "none"],
} as const;
type Values = typeof nonmonetaryExchangeClaimValues;
export type NonmonetaryExchangeBasis = Values["basis"][number];
export type NonmonetaryExchangeGainLoss = Values["gainLoss"][number];

/** What may be said about one result: the measurement basis and the disposal gain or loss. */
export interface NonmonetaryExchangeClaims {
  readonly basis: NonmonetaryExchangeBasis;
  readonly gainLoss: NonmonetaryExchangeGainLoss;
}

/** The exact facts the claims rest on: the chosen basis and its gain in cents. */
export interface NonmonetaryExchangeExact {
  readonly basis: NonmonetaryExchangeBasis;
  readonly gain: bigint;
}

/** S63 rule 27: FA-31's only claim gate; at carrying amount no gain or loss is recognised. */
export function nonmonetaryExchangeClaims({
  basis,
  gain,
}: NonmonetaryExchangeExact): NonmonetaryExchangeClaims {
  if (basis === "carryingAmount" || gain === 0n) return { basis, gainLoss: "none" };
  return { basis, gainLoss: gain > 0n ? "gain" : "loss" };
}
