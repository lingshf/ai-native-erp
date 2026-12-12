import { roundedUnits } from "./exact-decimal.ts";

// FAMA-51 (D1166 ③, S63 rules 23, 27 and 31): the one place MA-21's claims are decided. The
// calculation (high-low-calc.ts) calls it once with its exact facts and puts the answer in
// `result.claims`; the page, the demo answer and the Copilot instruction only read that field.
// Signs come from the exact b and a, so a value that shows as zero but is not zero has a
// `RoundsToZero` claim of its own (cases 10, 17, 18 and 19).

/** An exact ratio of whole numbers; the denominator is positive. */
export interface ExactRatio {
  readonly numerator: bigint;
  readonly denominator: bigint;
}

/**
 * The calculation's exact facts: activities in units, costs in cents. They never leave the
 * calculation: no result, context or answer carries them.
 */
export interface HighLowExact {
  /** b in cents per unit of activity. */
  readonly variableRate: ExactRatio;
  /** a in cents. */
  readonly fixedCost: ExactRatio;
  readonly high: { readonly activity: bigint; readonly cost: bigint };
  readonly low: { readonly activity: bigint; readonly cost: bigint };
  /** Every period's cost, high and low included. */
  readonly costs: readonly bigint[];
  /** x0, or null when no forecast is entered. */
  readonly forecast: bigint | null;
}

const signs = [
  "positive",
  "positiveRoundsToZero",
  "zero",
  "negativeRoundsToZero",
  "negative",
] as const;

/** Each claim's values. */
export const highLowClaimValues = {
  variable: signs,
  fixed: signs,
  extremes: ["same", "different"],
  prediction: ["notEntered", "withinRange", "outsideRange"],
} as const;
type Values = typeof highLowClaimValues;

export type SignClaim = (typeof signs)[number];
/** What may be said about one result: four enum values and no number. */
export type HighLowClaims = { readonly [Key in keyof Values]: Values[Key][number] };

/** b is shown to 0.0001 yuan, that is 0.01 cent; a to the cent. */
const B_SHOWN_PER_CENT = 100n;

/** The exact sign, and whether a non-zero value still shows as zero once rounded. */
function signClaim({ numerator, denominator }: ExactRatio, shownPerCent: bigint): SignClaim {
  if (numerator === 0n) return "zero";
  const showsZero = roundedUnits(numerator * shownPerCent, denominator) === 0n;
  if (numerator > 0n) return showsZero ? "positiveRoundsToZero" : "positive";
  return showsZero ? "negativeRoundsToZero" : "negative";
}

/** The high point has the highest cost and the low point the lowest (ties count as the same). */
function extremesClaim({ high, low, costs }: HighLowExact): HighLowClaims["extremes"] {
  const highest = costs.every((cost) => high.cost >= cost);
  const lowest = costs.every((cost) => low.cost <= cost);
  return highest && lowest ? "same" : "different";
}

/** Within [x low, x high], both ends included. */
function predictionClaim({ forecast, high, low }: HighLowExact): HighLowClaims["prediction"] {
  if (forecast === null) return "notEntered";
  return forecast >= low.activity && forecast <= high.activity ? "withinRange" : "outsideRange";
}

/** S63 rule 27: MA-21's only claim gate, called once by the calculation. */
export function highLowClaims(exact: HighLowExact): HighLowClaims {
  return {
    variable: signClaim(exact.variableRate, B_SHOWN_PER_CENT),
    fixed: signClaim(exact.fixedCost, 1n),
    extremes: extremesClaim(exact),
    prediction: predictionClaim(exact),
  };
}
