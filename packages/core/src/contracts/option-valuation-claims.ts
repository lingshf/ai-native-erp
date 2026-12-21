// FAMA-78 (D1312 ⑤, S63 rules 23, 27 and 31): the one place MA-35's claims are decided. The
// calculation (option-valuation-calc.ts) calls it once and puts the answer in `result.claims`;
// the page, the demo answer and the Copilot instruction only read it. All four cells are
// reachable; equality reads as "not" on both claims.

/** Each claim's values. */
export const optionValuationClaimValues = {
  moneyness: ["inTheMoney", "notInTheMoney"],
  timeValue: ["hasTimeValue", "noTimeValue"],
} as const;
type Values = typeof optionValuationClaimValues;
export type OptionValuationMoneyness = Values["moneyness"][number];
export type OptionValuationTimeValue = Values["timeValue"][number];

/** What may be said about one result: the call against the strike, its value against intrinsic. */
export interface OptionValuationClaims {
  readonly moneyness: OptionValuationMoneyness;
  readonly timeValue: OptionValuationTimeValue;
}

/** The figures the claims rest on, in cents. */
export interface OptionValuationClaimBasis {
  /** S0, the input. */
  readonly stockPrice: bigint;
  /** K, the input. */
  readonly strikePrice: bigint;
  /** TV = rounded C − IV, never negative. */
  readonly timeValue: bigint;
}

/** S63 rule 27: MA-35's only claim gate; S0 = K is not in the money, TV = 0 has no time value. */
export function optionValuationClaims(basis: OptionValuationClaimBasis): OptionValuationClaims {
  return {
    moneyness: basis.stockPrice > basis.strikePrice ? "inTheMoney" : "notInTheMoney",
    timeValue: basis.timeValue > 0n ? "hasTimeValue" : "noTimeValue",
  };
}
