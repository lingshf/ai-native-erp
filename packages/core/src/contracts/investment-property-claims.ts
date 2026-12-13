// FAMA-54 (D1183 ③, S63 rules 23, 27 and 31): the one place FA-27's claims are decided. The
// calculation (investment-property-calc.ts) calls it once with its exact facts and puts the answer
// in `result.claims`; the page, the demo answer and the Copilot instruction only read that field.

/** The calculation's exact facts in cents. They never leave the calculation. */
export interface InvestmentPropertyExact {
  /** FV_m − CA_m: the fair value model's cumulative profit over the cost model's. */
  readonly cumulative: bigint;
  /** FV_k − FV_{k−1} for each compared year, FV_0 being the cost. */
  readonly changes: readonly bigint[];
}

/** Each enum claim's values; the year numbers are plain numbers. */
export const investmentPropertyClaimValues = {
  cumulative: ["fvHigher", "fvLower", "equal"],
  fvLoss: ["none", "some"],
} as const;
type Values = typeof investmentPropertyClaimValues;

/** What may be said about one result: two enum values and where the falls lie. */
export interface InvestmentPropertyClaims {
  readonly cumulative: Values["cumulative"][number];
  readonly fvLoss: Values["fvLoss"][number];
  /** The first year (from 1) whose fair value falls, null when none does. */
  readonly firstLossYear: number | null;
  readonly lossYears: number;
}

function cumulativeClaim(cumulative: bigint): InvestmentPropertyClaims["cumulative"] {
  if (cumulative > 0n) return "fvHigher";
  return cumulative < 0n ? "fvLower" : "equal";
}

/** S63 rule 27: FA-27's only claim gate, called once by the calculation. */
export function investmentPropertyClaims(exact: InvestmentPropertyExact): InvestmentPropertyClaims {
  const lossYears = exact.changes.flatMap((change, at) => (change < 0n ? [at + 1] : []));
  return {
    cumulative: cumulativeClaim(exact.cumulative),
    fvLoss: lossYears.length ? "some" : "none",
    firstLossYear: lossYears[0] ?? null,
    lossYears: lossYears.length,
  };
}
