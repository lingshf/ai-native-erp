import { DomainError } from "@erp/core/domain";
import {
  BANK_CANDIDATES_LIMIT,
  type BankCandidates,
  bankCandidatesQuerySchema,
} from "@erp/core/contracts/bank-matching";
import { matchScope, requiredLine, today, wireJournalLine } from "./bank-match-commands.ts";
import { dayGap } from "./bank-matching.ts";
import type { BankStatementContext } from "./bank-statement-import.ts";
import { requiredStatement } from "./bank-statement-shared.ts";
import { checkedShape } from "./costing-posting-command.ts";

// FG26-B §5: the manual-match candidates of one line, nearest date first, one page at a time so
// every eligible journal line can be reached however many share the amount.

/** Where a candidate sits in the list: its order is by these fields, in this order. */
interface CandidateKey {
  readonly dayGap: number;
  readonly date: string;
  readonly entryId: string;
  readonly journalLineNo: number;
}
const byNearest = (a: CandidateKey, b: CandidateKey) =>
  a.dayGap - b.dayGap ||
  a.date.localeCompare(b.date) ||
  a.entryId.localeCompare(b.entryId) ||
  a.journalLineNo - b.journalLineNo;

const CURSOR = /^(\d{1,6})_(\d{4}-\d{2}-\d{2})_([0-9a-f-]{36})_(\d{1,4})$/u;
const cursorText = (key: CandidateKey) =>
  `${key.dayGap}_${key.date}_${key.entryId}_${key.journalLineNo}`;
function cursorAfter(cursor: string | undefined): CandidateKey | null {
  if (cursor === undefined) return null;
  const [, gap, date, entryId, journalLineNo] = CURSOR.exec(cursor) ?? [];
  if (!gap || !date || !entryId || !journalLineNo) throw new DomainError("INVALID_INPUT");
  return { dayGap: Number(gap), date, entryId, journalLineNo: Number(journalLineNo) };
}

/** §5 manual match: equal amounts dated from reconciling's start to today, the page after `cursor`. */
export async function lineCandidates(
  ctx: BankStatementContext,
  company: string,
  target: { id: string; lineNo: number },
  query: { cursor?: string },
): Promise<BankCandidates> {
  const after = cursorAfter(checkedShape(bankCandidatesQuerySchema, query).cursor);
  const statement = await requiredStatement(ctx.repo, company, target.id);
  const line = await requiredLine(ctx.repo, company, target.id, target.lineNo);
  const scope = await matchScope(ctx.repo, company, statement);
  const found = await ctx.repo.bankMatchCandidates(company, scope.accountCode, {
    from: scope.reconcileFrom,
    to: today(ctx),
    amountMinor: line.amountMinor,
  });
  const items = found
    .map((candidate) => ({
      ...wireJournalLine(candidate),
      dayGap: dayGap(candidate.date, line.date),
    }))
    .filter((item) => after === null || byNearest(item, after) > 0)
    .sort(byNearest);
  const page = items.slice(0, BANK_CANDIDATES_LIMIT);
  const last = page.at(-1);
  return {
    items: page,
    nextCursor: items.length > BANK_CANDIDATES_LIMIT && last ? cursorText(last) : null,
  };
}
