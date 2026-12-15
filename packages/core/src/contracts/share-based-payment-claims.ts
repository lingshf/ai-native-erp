// FAMA-58 (D1217, S63 rules 23, 27 and 31): the one place FA-29's claims are decided. The
// calculation (share-based-payment-calc.ts) calls it once with the exact yearly expenses and the
// exercise counts and puts the answer in `result.claims`; the page, the demo answer and the
// Copilot instruction only read it.

/** The exact facts the claims rest on: each year's expense in cents, M and V_n. */
export interface ShareBasedPaymentExact {
  readonly expenses: readonly bigint[];
  readonly exercisedPersons: bigint;
  readonly vested: bigint;
}

/** Each claim's values. */
export const shareBasedPaymentClaimValues = {
  reversal: ["none", "some"],
  exercise: ["none", "partial", "full"],
} as const;
type Values = typeof shareBasedPaymentClaimValues;

/** What may be said about one result: whether some year reversed, and how much was exercised. */
export interface ShareBasedPaymentClaims {
  readonly reversal: Values["reversal"][number];
  readonly exercise: Values["exercise"][number];
}

function exerciseClaim(persons: bigint, vested: bigint): ShareBasedPaymentClaims["exercise"] {
  if (persons === 0n) return "none";
  return persons === vested ? "full" : "partial";
}

/** S63 rule 27: FA-29's only claim gate, called once by the calculation. */
export function shareBasedPaymentClaims({
  expenses,
  exercisedPersons,
  vested,
}: ShareBasedPaymentExact): ShareBasedPaymentClaims {
  return {
    reversal: expenses.some((expense) => expense < 0n) ? "some" : "none",
    exercise: exerciseClaim(exercisedPersons, vested),
  };
}
