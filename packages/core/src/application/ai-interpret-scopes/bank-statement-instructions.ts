import type { BankStatementInterpretContext } from "./bank-statement.ts";

/**
 * FG26-C (§10): what the model is told about one bank statement; ai-interpret.ts adds the shared
 * rules, and `bankStatementClaimsInstruction` the reconciliation state this statement allows.
 */
export const bankStatementInstructions = [
  "Interpret the bank statement reconciliation in `context` in plain text only. First say the",
  "statement's status and whether any match has lost validity, then the line and match counts,",
  "then the opening and closing balances and the deposit and withdrawal totals, then the",
  "reconciliation: the ledger bank balance B_end, minus the outstanding ledger items T_out, plus",
  "the statement lines not yet booked T_ahead, compared with the closing balance; the difference",
  "is closing minus that sum. Quote amounts and counts exactly as given. Never guess which",
  "voucher or line causes a difference, never name a counterparty, and never suggest posting",
  "anything. When `teaching` is true, end with one paragraph on the principle: a bank",
  "reconciliation explains the timing differences between the bank's record and the ledger, and",
  "a difference left after them must be found and corrected. About the state, make only the",
  "claims listed at the end of this instruction.",
].join(" ");

export type BankStatementState = "balanced" | "unmatched" | "difference";

/** A decimal text is zero when it has no non-zero digit ("0.00"). */
const isZero = (amount: string) => !/[1-9]/u.test(amount);

/** §10's three answer states: a difference outranks unmatched lines. */
export function bankStatementState(context: BankStatementInterpretContext): BankStatementState {
  if (!isZero(context.figures.difference)) return "difference";
  return context.counts.unmatched > 0 ? "unmatched" : "balanced";
}

/** The claims this statement allows, in the answer's order. */
export function bankStatementClaimsInstruction(
  { figures, counts }: BankStatementInterpretContext,
  state: BankStatementState,
): string {
  const claim = {
    balanced: "The difference is zero and every line is matched: the statement is reconciled.",
    unmatched: `The difference is zero, but ${counts.unmatched} line(s) are still unmatched.`,
    difference: `The difference is ${figures.difference}, not zero: the statement does not reconcile yet.`,
  }[state];
  return `Claims allowed for this statement: ${claim}`;
}
