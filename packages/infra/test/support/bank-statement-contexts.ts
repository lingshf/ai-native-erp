// FG26-C (§10, D990): `bankStatement` ✦ contexts built the way the reader builds them, from a
// statement summary — for the demo answer cases and the demo length test.
import {
  type BankStatementInterpretContext,
  type BankStatementSummary,
  bankStatementContextOf,
} from "@erp/core/application";

type Summary = BankStatementSummary;
type Counts = Summary["counts"];
type CountChanges = Partial<Omit<Counts, "matchedBy">> & {
  matchedBy?: Partial<Counts["matchedBy"]>;
};
const MAX = BigInt(Number.MAX_SAFE_INTEGER);
const shared = { teaching: true, language: "zh" } as const;
const noMatches = { reference: 0, amountDate: 0, manual: 0, adjustment: 0, correction: 0 };

/** A three-line statement, every figure zero unless `changes` sets it. */
export function statementContext(
  changes: { status?: Summary["status"]; counts?: CountChanges } = {},
  figures: Partial<Summary["figures"]> = {},
): BankStatementInterpretContext {
  const counts = { lines: 3, unmatched: 3, ambiguous: 0, contended: 0, invalidated: 0 };
  const matchedBy = { ...noMatches, ...changes.counts?.matchedBy };
  return bankStatementContextOf(
    {
      status: changes.status ?? "open",
      counts: { ...counts, ...changes.counts, matchedBy },
      figures: {
        ...{ opening: 0n, closing: 0n, deposits: 0n, withdrawals: 0n },
        ...{ bEnd: 0n, tOut: 0n, tAhead: 0n, difference: 0n },
        ...figures,
      },
    },
    shared,
  );
}

/**
 * The widest context the reader can build: 2,000 lines, half deposits and half withdrawals that
 * each total ±MAX, so the statement opens and closes at zero, and a ledger ±MAX away from it.
 */
export function widestStatementContext(): BankStatementInterpretContext {
  const half = 1000;
  return statementContext(
    {
      status: "completed",
      counts: { lines: 2000, unmatched: half, ambiguous: half, contended: half, invalidated: half },
    },
    { deposits: MAX, withdrawals: MAX, bEnd: MAX, tAhead: -MAX, difference: -MAX },
  );
}

/** A small deterministic generator (a 32-bit LCG), so a failing sample can be named by index. */
function random(seed: number) {
  let state = seed >>> 0;
  return (below: number) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state % below;
  };
}

const statuses = ["open", "completed", "voided"] as const;

/** `count` in-range contexts: any status, counts up to 2,000 and figures up to ±MAX. */
export function seededStatementContexts(seed: number, count: number) {
  const next = random(seed);
  const amount = () => (BigInt(next(2 ** 26)) * BigInt(next(2 ** 26) + 1)) % MAX;
  const signed = () => (next(2) ? amount() : -amount());
  const lines = () => next(2001);
  return Array.from({ length: count }, (_, index) => ({
    index,
    context: statementContext(
      {
        status: statuses[next(statuses.length)] ?? "open",
        counts: { lines: lines(), unmatched: lines(), ambiguous: lines(), invalidated: lines() },
      },
      {
        ...{ opening: signed(), closing: signed(), deposits: amount(), withdrawals: amount() },
        ...{ bEnd: signed(), tOut: signed(), tAhead: signed() },
        difference: next(3) ? 0n : signed(),
      },
    ),
  }));
}
