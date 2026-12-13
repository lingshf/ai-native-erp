import type { AnswerCase } from "./demo-answer-cases-calculators.ts";
import { statementContext, widestStatementContext } from "./bank-statement-contexts.ts";

// FG26-C (§10, D990): `bankStatement` demo contexts — one per answer state, a completed statement
// that has lost matches, and the widest context the reader can build.
export const bankStatementAnswerCases: readonly AnswerCase[] = [
  {
    name: "bank statement reconciled",
    context: statementContext(
      { counts: { unmatched: 0, matchedBy: { reference: 3 } } },
      { closing: 115_000n, bEnd: 115_000n },
    ),
  },
  { name: "bank statement with unmatched lines", context: statementContext() },
  {
    name: "bank statement with a difference",
    context: statementContext({}, { closing: 115_000n, bEnd: 110_000n, difference: 5_000n }),
  },
  {
    name: "bank statement completed, matches lost",
    context: statementContext({ status: "completed", counts: { unmatched: 1, invalidated: 1 } }),
  },
  { name: "bank statement at its widest", context: widestStatementContext() },
];
