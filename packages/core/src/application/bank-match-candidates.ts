import { DomainError } from "@erp/core/domain";
import {
  BANK_CANDIDATES_LIMIT,
  type BankCandidates,
  bankCandidatesQuerySchema,
} from "@erp/core/contracts/bank-matching";
import { matchScope, requiredLine, today, wireJournalLine } from "./bank-match-commands.ts";
import { dayGap } from "./bank-matching.ts";
import type { CandidateAfter } from "./bank-match-repository.ts";
import type { BankStatementContext } from "./bank-statement-import.ts";
import { requiredStatement } from "./bank-statement-shared.ts";
import { checkedShape } from "./costing-posting-command.ts";

// FG26-B §5: the manual-match candidates of one line, nearest date first, one page at a time so
// every eligible journal line can be reached however many share the amount. Storage orders and
// limits the read; this keeps only the cursor and the wire shape.

const CURSOR = /^(\d{1,6})_(\d{4}-\d{2}-\d{2})_([0-9a-f-]{36})_(\d{1,4})$/u;
const cursorText = (item: BankCandidates["items"][number]) =>
  `${item.dayGap}_${item.date}_${item.entryId}_${item.journalLineNo}`;
function cursorAfter(cursor: string | undefined): CandidateAfter | null {
  if (cursor === undefined) return null;
  const [, gap, date, entryId, lineNo] = CURSOR.exec(cursor) ?? [];
  if (!gap || !date || !entryId || !lineNo) throw new DomainError("INVALID_INPUT");
  return { dayGap: Number(gap), date, entryId, lineNo: Number(lineNo) };
}

/**
 * §5 manual match: equal amounts dated from reconciling's start to today, the page after `cursor`;
 * with `amount=cent`, §6's correction candidates one minor unit away instead.
 */
export async function lineCandidates(
  ctx: BankStatementContext,
  company: string,
  target: { id: string; lineNo: number },
  query: { cursor?: string; amount?: string },
): Promise<BankCandidates> {
  const { cursor, amount } = checkedShape(bankCandidatesQuerySchema, query);
  const after = cursorAfter(cursor);
  const statement = await requiredStatement(ctx.repo, company, target.id);
  const line = await requiredLine(ctx.repo, company, target.id, target.lineNo);
  const scope = await matchScope(ctx.repo, company, statement);
  const found = await ctx.repo.bankCandidatePage(
    company,
    scope.accountCode,
    {
      from: scope.reconcileFrom,
      to: today(ctx),
      amountMinor: line.amountMinor,
      lineDate: line.date,
      after,
      offByCent: amount === "cent",
    },
    BANK_CANDIDATES_LIMIT + 1,
  );
  const items = found.slice(0, BANK_CANDIDATES_LIMIT).map((candidate) => ({
    ...wireJournalLine(candidate),
    dayGap: dayGap(candidate.date, line.date),
  }));
  const last = items.at(-1);
  return {
    items,
    nextCursor: found.length > BANK_CANDIDATES_LIMIT && last ? cursorText(last) : null,
  };
}
