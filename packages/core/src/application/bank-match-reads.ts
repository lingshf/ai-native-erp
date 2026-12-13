import { DomainError } from "@erp/core/domain";
import { BANK_MAX_MINOR } from "@erp/core/contracts/bank-statement";
import {
  BANK_OUTSTANDING_PAGE_SIZE,
  type BankLineMatch,
  type BankLineStatus,
  type BankReconciliationOutcome,
  bankReconciliationQuerySchema,
} from "@erp/core/contracts/bank-matching";
import {
  autoMatchCandidates,
  matchScope,
  wireJournalLine,
  wireMatch,
} from "./bank-match-commands.ts";
import type { OutstandingAfter, ReconciliationSums } from "./bank-match-repository.ts";
import { autoMatch } from "./bank-matching.ts";
import type { BankStatementScope, StoredBankStatement } from "./bank-statement-repository.ts";
import { money, requiredStatement } from "./bank-statement-shared.ts";
import { checkedShape } from "./costing-posting-command.ts";

// FG26-B §5, §7, §11: each line's match state for the detail, and the read-only reconciliation
// view — B_end, T_out, T_ahead, the difference, the outstanding items and the lines to book.

export interface BankLineState {
  readonly status: BankLineStatus;
  readonly match: BankLineMatch | null;
}

/**
 * Matched lines carry their valid match; a lost match shows `invalidated`; the rest are judged as
 * the next automatic match would see them (`pending` pairs, else the §5 unmatched kind).
 */
export async function bankLineStates(
  repo: BankStatementScope,
  company: string,
  statement: StoredBankStatement,
): Promise<ReadonlyMap<number, BankLineState>> {
  const states = new Map<number, BankLineState>();
  const scope = await matchScope(repo, company, statement);
  const lines = await repo.unmatchedBankLines(company, statement.id);
  const { pairs, unmatched } = autoMatch(lines, await autoMatchCandidates(repo, company, scope));
  for (const pair of pairs) states.set(pair.lineNo, { status: "pending", match: null });
  for (const [lineNo, kind] of unmatched) states.set(lineNo, { status: kind, match: null });
  for (const lineNo of await repo.invalidatedBankLines(company, statement.id))
    states.set(lineNo, { status: "invalidated", match: null });
  for (const match of await repo.validBankMatches(company, statement.id))
    states.set(match.lineNo, { status: "matched", match: wireMatch(match) });
  return states;
}

const abs = (value: bigint) => (value < 0n ? -value : value);
/** §7: every figure within ±MAX, or `amount_range`; never a floating approximation. */
export function reconcileFigures(closingMinor: number, sums: ReconciliationSums | null) {
  if (sums === null) return null;
  const difference = BigInt(closingMinor) - (sums.bEnd - sums.tOut + sums.tAhead);
  const figures = { ...sums, difference };
  const max = BigInt(BANK_MAX_MINOR);
  return Object.values(figures).every((figure) => abs(figure) <= max) ? figures : null;
}

const CURSOR = /^(\d{4}-\d{2}-\d{2})_([0-9a-f-]{36})_(\d{1,4})$/u;
const cursorText = (after: OutstandingAfter) => `${after.date}_${after.entryId}_${after.lineNo}`;
function cursorAfter(cursor: string | undefined): OutstandingAfter | null {
  if (cursor === undefined) return null;
  const [, date, entryId, lineNo] = CURSOR.exec(cursor) ?? [];
  if (!date || !entryId || !lineNo) throw new DomainError("INVALID_INPUT");
  return { date, entryId, lineNo: Number(lineNo) };
}

/** §7, read only: the figures, a page of outstanding items, and the lines still to book (待记账). */
export async function bankReconciliation(
  repo: BankStatementScope,
  company: string,
  id: string,
  query: { cursor?: string },
): Promise<BankReconciliationOutcome> {
  const { cursor } = checkedShape(bankReconciliationQuerySchema, query);
  const after = cursorAfter(cursor);
  const statement = await requiredStatement(repo, company, id);
  const scope = await matchScope(repo, company, statement);
  const figures = reconcileFigures(
    statement.closingMinor,
    await repo.reconciliationSums(company, scope),
  );
  if (figures === null) return { status: "invalid", reason: "amount_range" };
  const limit = BANK_OUTSTANDING_PAGE_SIZE;
  const rows = await repo.outstandingBankLines(company, scope, after, limit + 1);
  const items = rows.slice(0, limit);
  const last = items.at(-1);
  const matched = new Set((await repo.validBankMatches(company, id)).map((match) => match.lineNo));
  const lineNos = Array.from({ length: statement.lineCount }, (_, index) => index + 1);
  return {
    status: "ok",
    reconciliation: {
      bEnd: money(figures.bEnd),
      tOut: money(figures.tOut),
      tAhead: money(figures.tAhead),
      difference: money(figures.difference),
      outstanding: items.map((item) => ({ ...wireJournalLine(item), settled: item.settled })),
      nextCursor:
        rows.length > limit && last
          ? cursorText({ date: last.date, entryId: last.entryId, lineNo: last.lineNo })
          : null,
      unmatchedLines: lineNos.filter((lineNo) => !matched.has(lineNo)),
    },
  };
}
