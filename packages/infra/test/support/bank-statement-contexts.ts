// FG26-C (§10, D990): `bankStatement` ✦ contexts built the way the reader builds them, from a
// statement summary — for the demo answer cases and the demo length test. Length samples (the
// widest and the seeded ones) are statements the save path accepts; see `summaryIssue` (rule 36).
import {
  type BankStatementInterpretContext,
  type BankStatementSummary,
  bankStatementContextOf,
} from "@erp/core/application";
import { BANK_STATEMENT_MAX_LINES } from "@erp/core/contracts/bank-statement";
import { reconcileFigures } from "../../../core/src/application/bank-match-reads.ts";
import { withinAmountTotal } from "../../../core/src/application/bank-statement-csv.ts";

type Summary = BankStatementSummary;
type Counts = Summary["counts"];
type Figures = Summary["figures"];
type CountChanges = Partial<Omit<Counts, "matchedBy">> & {
  matchedBy?: Partial<Counts["matchedBy"]>;
};
const MAX = BigInt(Number.MAX_SAFE_INTEGER);
const shared = { teaching: true, language: "zh" } as const;
const noMatches = { reference: 0, amountDate: 0, manual: 0, adjustment: 0, correction: 0 };
const zeroFigures = { opening: 0n, closing: 0n, deposits: 0n, withdrawals: 0n };
const zeroLedger = { bEnd: 0n, tOut: 0n, tAhead: 0n, difference: 0n };

/** A three-line statement, every figure zero unless `changes` sets it. */
export function statementSummary(
  changes: { status?: Summary["status"]; counts?: CountChanges } = {},
  figures: Partial<Figures> = {},
): Summary {
  const counts = { lines: 3, unmatched: 3, ambiguous: 0, contended: 0, invalidated: 0 };
  const matchedBy = { ...noMatches, ...changes.counts?.matchedBy };
  return {
    status: changes.status ?? "open",
    counts: { ...counts, ...changes.counts, matchedBy },
    figures: { ...zeroFigures, ...zeroLedger, ...figures },
  };
}

export const contextOf = (summary: Summary): BankStatementInterpretContext =>
  bankStatementContextOf(summary, shared);

export const statementContext = (...args: Parameters<typeof statementSummary>) =>
  contextOf(statementSummary(...args));

/**
 * Rule 36: why the save path would never produce this summary, or null when it would — the
 * import's line count, `amount_total` and `balance_mismatch` checks, and the reader's ±MAX guard.
 */
export function summaryIssue({ status, counts, figures }: Summary): string | null {
  const { opening, closing, deposits, withdrawals } = figures;
  if (status === "voided") return "voided: the reader answers 404";
  if (counts.lines < 1 || counts.lines > BANK_STATEMENT_MAX_LINES) return "line_count";
  const matched = Object.values(counts.matchedBy).reduce((sum, count) => sum + count, 0);
  if (matched + counts.unmatched !== counts.lines) return "matched + unmatched ≠ lines";
  if (counts.ambiguous + counts.contended + counts.invalidated > counts.unmatched)
    return "more line states than unmatched lines";
  const signs = Number(deposits > 0n) + Number(withdrawals > 0n);
  if (deposits < 0n || withdrawals < 0n || signs === 0 || signs > counts.lines)
    return "totals do not fit nonzero line amounts";
  if (!withinAmountTotal(opening, closing, deposits, withdrawals)) return "amount_total";
  if (opening + deposits - withdrawals !== closing) return "balance_mismatch";
  const reconciled = reconcileFigures(Number(closing), figures);
  if (reconciled === null) return "amount_range";
  if (reconciled.difference !== figures.difference) return "difference ≠ the identity";
  return null;
}

/**
 * The widest summary the save path accepts, every slot the answer prints at its widest text:
 * 2,000 lines all unmatched (1,000 + 500 + 500 in the line states) and every amount 18
 * characters — balances at −MAX, totals at MAX that cancel, and a ledger at −MAX/2, −(MAX − 1)
 * and −MAX/2 whose sum −MAX/2 + (MAX − 1) − MAX/2 is zero, which leaves a −MAX difference.
 */
export function widestStatementSummary(): Summary {
  const lines = BANK_STATEMENT_MAX_LINES;
  const half = MAX / 2n;
  return statementSummary(
    {
      status: "completed",
      counts: { lines, unmatched: lines, ambiguous: 1000, contended: 500, invalidated: 500 },
    },
    {
      ...{ opening: -MAX, closing: -MAX, deposits: MAX, withdrawals: MAX },
      ...{ bEnd: -half, tOut: -2n * half, tAhead: -half, difference: -MAX },
    },
  );
}
export const widestStatementContext = () => contextOf(widestStatementSummary());

/** A small deterministic generator (a 32-bit LCG), so a failing sample can be named by index. */
function random(seed: number) {
  let state = seed >>> 0;
  return (below: number) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state % below;
  };
}
type Next = ReturnType<typeof random>;

/** Up to 2,000 lines, split into matches by rule and unmatched lines in their states. */
function seededCounts(next: Next): CountChanges {
  const lines = 2 + next(BANK_STATEMENT_MAX_LINES - 1);
  const unmatched = next(lines + 1);
  let unclaimed = lines - unmatched;
  const share = () => {
    const taken = next(unclaimed + 1);
    unclaimed -= taken;
    return taken;
  };
  const matchedBy = { reference: share(), amountDate: share(), manual: share() };
  const rest = { adjustment: share(), correction: unclaimed };
  const ambiguous = next(unmatched + 1);
  const contended = next(unmatched - ambiguous + 1);
  const invalidated = next(unmatched - ambiguous - contended + 1);
  return {
    lines,
    unmatched,
    matchedBy: { ...matchedBy, ...rest },
    ambiguous,
    contended,
    invalidated,
  };
}

/**
 * Balances up to ±MAX/2 joined by totals that keep both within MAX, and ledger sums up to ±MAX/6,
 * so the difference stays within MAX; two in three statements are balanced (difference zero).
 */
function seededFigures(next: Next): Figures {
  const upTo = (limit: bigint) =>
    (BigInt(next(2 ** 26)) * BigInt(next(2 ** 26) + 1)) % (limit + 1n);
  const signed = (limit: bigint) => (next(2) ? upTo(limit) : -upTo(limit));
  const [opening, closing] = [signed(MAX / 2n), signed(MAX / 2n)];
  const change = closing - opening;
  const both = 1n + upTo(MAX - (change < 0n ? -change : change) - 1n);
  const [deposits, withdrawals] = change > 0n ? [change + both, both] : [both, both - change];
  const [bEnd, tOut] = [signed(MAX / 6n), signed(MAX / 6n)];
  const tAhead = next(3) ? closing - bEnd + tOut : signed(MAX / 6n);
  const difference = closing - (bEnd - tOut + tAhead);
  return { opening, closing, deposits, withdrawals, bEnd, tOut, tAhead, difference };
}

const statuses = ["open", "completed"] as const;

/** `count` summaries the save path accepts, each with its index, so a failure names its sample. */
export function seededStatementSummaries(seed: number, count: number) {
  const next = random(seed);
  return Array.from({ length: count }, (_, index) => {
    const status = statuses[next(statuses.length)] ?? "open";
    const summary = statementSummary({ status, counts: seededCounts(next) }, seededFigures(next));
    return { index, summary };
  });
}
