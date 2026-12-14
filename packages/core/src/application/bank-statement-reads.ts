import { DomainError } from "@erp/core/domain";
import type {
  BankStatementDetail,
  BankStatementPage,
  BankStatementSummary,
  BankStatementVoidOutcome,
} from "@erp/core/contracts/bank-statement";
import {
  BANK_STATEMENT_LINES_PAGE_SIZE,
  BANK_STATEMENTS_PAGE_SIZE,
  bankStatementQuerySchema,
  bankStatementsQuerySchema,
} from "@erp/core/contracts/bank-statement";
import { requiredCompany } from "./bank-accounts.ts";
import type { BankStatementContext } from "./bank-statement-import.ts";
import type {
  BankStatementLineRow,
  BankStatementScope,
  BankStatementsAfter,
  StoredBankStatement,
} from "./bank-statement-repository.ts";
import { type BankLineState, bankLineStates } from "./bank-match-reads.ts";
import { money, requiredStatement } from "./bank-statement-shared.ts";
import { checkedShape } from "./costing-posting-command.ts";

// FG26-A §4 void and §11: the statement list, one statement with a page of its lines, and void.

function wireSummary(row: StoredBankStatement): BankStatementSummary {
  return {
    id: row.id,
    bankAccount: row.bankAccount,
    number: row.number,
    startDate: row.startDate,
    endDate: row.endDate,
    opening: money(row.openingMinor),
    closing: money(row.closingMinor),
    lineCount: row.lineCount,
    status: row.status,
    replacesNumber: row.replacesNumber,
    createdAt: row.createdAt,
  };
}

const UNJUDGED: BankLineState = { status: "noCandidate", match: null };
const wireLine =
  (states: ReadonlyMap<number, BankLineState>, standing: ReadonlyMap<number, string[]>) =>
  ({ amountMinor, ...line }: BankStatementLineRow) => ({
    ...line,
    amount: money(amountMinor),
    ...(states.get(line.lineNo) ?? UNJUDGED),
    adjustments: standing.get(line.lineNo) ?? [],
  });

/** §6: each line's adjustments whose BANK entry still stands, the ones it may reverse. */
async function standingByLine(repo: BankStatementScope, company: string, id: string) {
  const byLine = new Map<number, string[]>();
  for (const { lineNo, id: adjustment } of await repo.standingBankAdjustments(company, id))
    byLine.set(lineNo, [...(byLine.get(lineNo) ?? []), adjustment]);
  return byLine;
}

const CURSOR = /^(\d{4}-\d{2}-\d{2})_([0-9a-f-]{36})$/u;
const cursorText = (row: StoredBankStatement) => `${row.startDate}_${row.id}`;
function cursorAfter(cursor: string | undefined): BankStatementsAfter | null {
  if (cursor === undefined) return null;
  const [, startDate, id] = CURSOR.exec(cursor) ?? [];
  if (!startDate || !id) throw new DomainError("INVALID_INPUT");
  return { startDate, id };
}

/** One account's statements, latest start date first, `BANK_STATEMENTS_PAGE_SIZE` at a time. */
export async function bankStatementList(
  repo: BankStatementScope,
  company: string,
  query: { bankAccount: string; cursor?: string },
): Promise<BankStatementPage> {
  const { bankAccount, cursor } = checkedShape(bankStatementsQuerySchema, query);
  await requiredCompany(repo, company);
  if ((await repo.bankAccount(company, bankAccount)) === null) throw new DomainError("NOT_FOUND");
  const limit = BANK_STATEMENTS_PAGE_SIZE;
  const rows = await repo.bankStatementsPage(company, bankAccount, cursorAfter(cursor), limit + 1);
  const items = rows.slice(0, limit);
  const last = items.at(-1);
  return {
    items: items.map(wireSummary),
    nextCursor: rows.length > limit && last ? cursorText(last) : null,
  };
}

/** §11: any `page` text works; it falls back to the first page, or to the last when too far. */
function pageNumber(page: string | undefined, pageCount: number): number {
  const asked = page !== undefined && /^\d{1,9}$/u.test(page) ? Number(page) : 1;
  return Math.min(Math.max(asked, 1), pageCount);
}

export async function bankStatementDetail(
  repo: BankStatementScope,
  company: string,
  id: string,
  query: { page?: string },
): Promise<BankStatementDetail> {
  const { page } = checkedShape(bankStatementQuerySchema, query);
  const statement = await requiredStatement(repo, company, id);
  const size = BANK_STATEMENT_LINES_PAGE_SIZE;
  const pageCount = Math.max(1, Math.ceil(statement.lineCount / size));
  const shown = pageNumber(page, pageCount);
  const lines = await repo.bankStatementLines(company, id, (shown - 1) * size, size);
  const states = await bankLineStates(repo, company, statement);
  const invalidatedLines = [...states]
    .filter(([, state]) => state.status === "invalidated")
    .map(([lineNo]) => lineNo)
    .sort((a, b) => a - b);
  return {
    ...wireSummary(statement),
    page: shown,
    pageCount,
    lines: lines.map(wireLine(states, await standingByLine(repo, company, id))),
    invalidatedLines,
  };
}

/** §4: only the account's latest open statement, and only without live matches or adjustments. */
export async function voidStatement(
  ctx: BankStatementContext,
  company: string,
  id: string,
): Promise<BankStatementVoidOutcome> {
  const statement = await requiredStatement(ctx.repo, company, id);
  if (statement.status === "completed")
    return { status: "conflict", reason: "statement_completed" };
  const latest = await ctx.repo.latestBankStatement(company, statement.bankAccount);
  const blocked =
    statement.status === "voided" ||
    latest?.id !== id ||
    (await ctx.repo.bankStatementHasLiveWork(company, id));
  if (blocked) return { status: "conflict", reason: "void_blocked" };
  await ctx.repo.insertBankStatementVoid(company, id, ctx.tools.now());
  return { status: "voided", statement: wireSummary({ ...statement, status: "voided" }) };
}
