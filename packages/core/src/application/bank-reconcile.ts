import type {
  BankCompleteOutcome,
  BankInvalidStatement,
  BankReopenOutcome,
  BankReopenRequest,
} from "@erp/core/contracts/bank-closing";
import { bankReopenSchema } from "@erp/core/contracts/bank-closing";
import type { BankInvalidLine } from "./bank-adjustment-repository.ts";
import { closedReason, matchScope } from "./bank-match-commands.ts";
import { reconcileFigures } from "./bank-match-reads.ts";
import type { BankStatementContext } from "./bank-statement-import.ts";
import { money, requiredStatement } from "./bank-statement-shared.ts";
import { checkedShape } from "./costing-posting-command.ts";

// FG26-C §7: completing a statement's reconciliation, and reopening the latest completed one.

/** How many invalidated lines of earlier statements `previous_invalid` lists at most. */
export const PREVIOUS_INVALID_LIMIT = 100;

/** The lines grouped by statement, in the order the repository returned them. */
function byStatement(lines: readonly BankInvalidLine[]): BankInvalidStatement[] {
  const grouped = new Map<string, number[]>();
  for (const { number, lineNo } of lines)
    grouped.set(number, [...(grouped.get(number) ?? []), lineNo]);
  return [...grouped].map(([number, lineNos]) => ({ number, lines: lineNos }));
}

/** §7, in order: earlier statements done and sound, every line matched, then the identity. */
export async function completeStatement(
  ctx: BankStatementContext,
  company: string,
  id: string,
): Promise<BankCompleteOutcome> {
  const statement = await requiredStatement(ctx.repo, company, id);
  const reason = closedReason(statement);
  if (reason) return { status: "conflict", reason };
  const { bankAccount, startDate } = statement;
  if (await ctx.repo.earlierOpenStatement(company, bankAccount, startDate))
    return { status: "conflict", reason: "previous_open" };
  const invalid = await ctx.repo.earlierInvalidLines(
    company,
    bankAccount,
    startDate,
    PREVIOUS_INVALID_LIMIT,
  );
  if (invalid.length > 0)
    return { status: "conflict", reason: "previous_invalid", statements: byStatement(invalid) };
  const lines = await ctx.repo.bankLinesWithoutValidMatch(company, id);
  if (lines.length > 0) return { status: "conflict", reason: "unmatched_lines", lines };
  const scope = await matchScope(ctx.repo, company, statement);
  const sums = await ctx.repo.reconciliationSums(company, scope);
  const figures = reconcileFigures(statement.closingMinor, sums);
  if (sums === null || figures === null) return { status: "unprocessable", reason: "amount_range" };
  if (figures.difference !== 0n)
    return {
      status: "conflict",
      reason: "reconcile_difference",
      difference: money(figures.difference),
    };
  await ctx.repo.insertBankStatementEvent(
    company,
    id,
    { kind: "completed", snapshot: sums },
    ctx.tools.now(),
  );
  return {
    status: "completed",
    snapshot: { bEnd: money(sums.bEnd), tOut: money(sums.tOut), tAhead: money(sums.tAhead) },
  };
}

/** §7: only the account's latest completed statement reopens; earlier ones follow one by one. */
export async function reopenStatement(
  ctx: BankStatementContext,
  company: string,
  id: string,
  request: BankReopenRequest,
): Promise<BankReopenOutcome> {
  const reason = checkedShape(bankReopenSchema, request).reason.trim();
  const statement = await requiredStatement(ctx.repo, company, id);
  const latest = await ctx.repo.latestCompletedStatement(company, statement.bankAccount);
  if (latest?.id !== id) return { status: "conflict", reason: "reopen_not_latest" };
  await ctx.repo.insertBankStatementEvent(
    company,
    id,
    { kind: "reopened", reason },
    ctx.tools.now(),
  );
  return { status: "reopened" };
}
