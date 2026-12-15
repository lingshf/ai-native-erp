// FAMA-59 (D1225 ③, S63 rules 23, 27 and 31): the one place FA-30's claims are decided. The
// calculation (debt-restructuring-calc.ts) calls it once with the exact gains in cents and puts
// the answer in `result.claims`; the page, the demo answer and the Copilot instruction only read
// it.

/** The exact facts the claims rest on: each side's gain in cents, negative for a loss. */
export interface DebtRestructuringExact {
  readonly creditorGain: bigint;
  readonly debtorGain: bigint;
}

/** Each claim's values. */
export const debtRestructuringClaimValues = {
  creditor: ["loss", "none", "gain"],
  debtor: ["gain", "none", "loss"],
} as const;
type Values = typeof debtRestructuringClaimValues;
export type DebtRestructuringOutcome = Values["creditor"][number];

/** What may be said about one result: each side's outcome by the sign of its exact gain. */
export interface DebtRestructuringClaims {
  readonly creditor: DebtRestructuringOutcome;
  readonly debtor: DebtRestructuringOutcome;
}

const outcomeOf = (gain: bigint): DebtRestructuringOutcome => {
  if (gain === 0n) return "none";
  return gain > 0n ? "gain" : "loss";
};

/** S63 rule 27: FA-30's only claim gate, called once by the calculation. */
export function debtRestructuringClaims({
  creditorGain,
  debtorGain,
}: DebtRestructuringExact): DebtRestructuringClaims {
  return { creditor: outcomeOf(creditorGain), debtor: outcomeOf(debtorGain) };
}
