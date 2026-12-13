import { DomainError } from "@erp/core/domain";
import {
  BANK_CANDIDATES_LIMIT,
  type BankAutoMatchOutcome,
  type BankCandidates,
  type BankMatchOutcome,
  type BankMatchRequest,
  type BankUnmatchOutcome,
} from "@erp/core/contracts/bank-matching";
import type { BankMatchRow, BankMatchScope, StoredBankMatch } from "./bank-match-repository.ts";
import {
  type AutoMatchPair,
  autoMatch,
  dayGap,
  MATCH_WINDOW_DAYS,
  type MatchCandidate,
  shiftDays,
  type UnmatchedKind,
} from "./bank-matching.ts";
import type { BankStatementContext } from "./bank-statement-import.ts";
import type { BankStatementScope, StoredBankStatement } from "./bank-statement-repository.ts";
import { money, requiredStatement } from "./bank-statement-shared.ts";

// FG26-B §5: automatic match, the manual-match candidates of one line, manual match and unmatch.
// None of them writes a journal entry (TC-126).

/** The account and dates a statement's matching works within (§5, §7). */
export async function matchScope(
  repo: BankStatementScope,
  company: string,
  statement: StoredBankStatement,
): Promise<BankMatchScope> {
  const account = await repo.bankAccount(company, statement.bankAccount);
  if (account === null) throw new DomainError("NOT_FOUND");
  const reconcileFrom = await repo.reconcileFrom(company, statement.bankAccount);
  return {
    statementId: statement.id,
    bankAccount: statement.bankAccount,
    accountCode: account.accountCode,
    startDate: statement.startDate,
    endDate: statement.endDate,
    reconcileFrom: reconcileFrom ?? statement.startDate,
  };
}

/** Matching changes only an open statement. */
const closedReason = (statement: StoredBankStatement) =>
  statement.status === "voided"
    ? "statement_voided"
    : statement.status === "completed"
      ? "statement_completed"
      : null;

/** §5 candidates for the automatic match: the statement's dates ± 3 days, not before reconciling began. */
export function autoMatchCandidates(
  repo: BankStatementScope,
  company: string,
  scope: BankMatchScope,
) {
  const earliest = shiftDays(scope.startDate, -MATCH_WINDOW_DAYS);
  return repo.bankMatchCandidates(company, scope.accountCode, {
    from: earliest > scope.reconcileFrom ? earliest : scope.reconcileFrom,
    to: shiftDays(scope.endDate, MATCH_WINDOW_DAYS),
  });
}

function matchRow(
  ctx: BankStatementContext,
  statementId: string,
  pair: Pick<AutoMatchPair, "lineNo" | "candidate" | "dayGap"> & { rule: BankMatchRow["rule"] },
): BankMatchRow {
  return {
    id: ctx.tools.id(),
    statementId,
    lineNo: pair.lineNo,
    entryId: pair.candidate.entryId,
    journalLineNo: pair.candidate.lineNo,
    rule: pair.rule,
    dayGap: pair.dayGap,
    crossPeriodConfirmed: pair.dayGap > MATCH_WINDOW_DAYS,
    createdAt: ctx.tools.now(),
  };
}

/** §5: one write of every pair both rounds settle; the rest are reported by kind. */
export async function autoMatchStatement(
  ctx: BankStatementContext,
  company: string,
  id: string,
): Promise<BankAutoMatchOutcome> {
  const statement = await requiredStatement(ctx.repo, company, id);
  const reason = closedReason(statement);
  if (reason) return { status: "conflict", reason };
  const scope = await matchScope(ctx.repo, company, statement);
  const lines = await ctx.repo.unmatchedBankLines(company, id);
  const { pairs, unmatched } = autoMatch(
    lines,
    await autoMatchCandidates(ctx.repo, company, scope),
  );
  await ctx.repo.insertBankMatches(
    company,
    pairs.map((pair) => matchRow(ctx, id, pair)),
  );
  const linesOf = (kind: UnmatchedKind) =>
    [...unmatched].filter(([, each]) => each === kind).map(([lineNo]) => lineNo);
  return {
    status: "matched",
    result: {
      matched: pairs.length,
      ambiguous: linesOf("ambiguous").sort((a, b) => a - b),
      contended: linesOf("contended").sort((a, b) => a - b),
    },
  };
}

async function requiredLine(repo: BankStatementScope, company: string, id: string, lineNo: number) {
  const [line] = await repo.bankStatementLines(company, id, lineNo - 1, 1);
  if (line?.lineNo !== lineNo) throw new DomainError("NOT_FOUND");
  return line;
}

const today = (ctx: BankStatementContext) => ctx.tools.now().slice(0, 10);
export const wireJournalLine = (candidate: MatchCandidate) => ({
  entryId: candidate.entryId,
  journalLineNo: candidate.lineNo,
  date: candidate.date,
  amount: money(candidate.amountMinor),
  sourceRef: candidate.sourceRef,
  memo: candidate.memo,
});

/** §5 manual match: equal amounts dated from reconciling's start to today, nearest first. */
export async function lineCandidates(
  ctx: BankStatementContext,
  company: string,
  id: string,
  lineNo: number,
): Promise<BankCandidates> {
  const statement = await requiredStatement(ctx.repo, company, id);
  const line = await requiredLine(ctx.repo, company, id, lineNo);
  const scope = await matchScope(ctx.repo, company, statement);
  const found = await ctx.repo.bankMatchCandidates(company, scope.accountCode, {
    from: scope.reconcileFrom,
    to: today(ctx),
    amountMinor: line.amountMinor,
  });
  const items = found.map((candidate) => ({
    ...wireJournalLine(candidate),
    dayGap: dayGap(candidate.date, line.date),
  }));
  items.sort(
    (a, b) =>
      a.dayGap - b.dayGap ||
      a.date.localeCompare(b.date) ||
      a.entryId.localeCompare(b.entryId) ||
      a.journalLineNo - b.journalLineNo,
  );
  return { items: items.slice(0, BANK_CANDIDATES_LIMIT) };
}

export const wireMatch = (match: Omit<StoredBankMatch, "statementId" | "lineNo" | "valid">) => ({
  id: match.id,
  rule: match.rule,
  entryId: match.entryId,
  journalLineNo: match.journalLineNo,
  dayGap: match.dayGap,
});

/** §5 manual match: the recorded work on the line first, then the voucher, then amount and date. */
export async function matchLine(
  ctx: BankStatementContext,
  company: string,
  request: BankMatchRequest,
): Promise<BankMatchOutcome> {
  const { statementId, lineNo, entryId, journalLineNo } = request;
  const statement = await requiredStatement(ctx.repo, company, statementId);
  const reason = closedReason(statement);
  if (reason) return { status: "conflict", reason };
  const line = await requiredLine(ctx.repo, company, statementId, lineNo);
  const matches = await ctx.repo.validBankMatches(company, statementId);
  if (matches.some((match) => match.lineNo === lineNo))
    return { status: "conflict", reason: "already_matched" };
  const adjustments = await ctx.repo.liveBankAdjustments(company, statementId, lineNo);
  if (adjustments.length > 0)
    return { status: "conflict", reason: "reverse_required", adjustments };
  const scope = await matchScope(ctx.repo, company, statement);
  const found = await ctx.repo.bankJournalLine(company, scope.accountCode, entryId, journalLineNo);
  if (found === null) throw new DomainError("NOT_FOUND");
  const { candidate, line: voucher } = found;
  if (!candidate || voucher.date < scope.reconcileFrom || voucher.date > today(ctx))
    return { status: "conflict", reason: "not_candidate" };
  if (voucher.amountMinor !== line.amountMinor)
    return { status: "invalid", reason: "amount_mismatch" };
  const gap = dayGap(voucher.date, line.date);
  if (gap > MATCH_WINDOW_DAYS && request.confirmCrossPeriod !== true)
    return { status: "invalid", reason: "cross_period_unconfirmed" };
  const row = matchRow(ctx, statementId, {
    lineNo,
    candidate: voucher,
    dayGap: gap,
    rule: "manual",
  });
  await ctx.repo.insertBankMatches(company, [row]);
  return { status: "matched", match: wireMatch({ ...row, entryId, journalLineNo }) };
}

/** §5: only a valid automatic or manual match of an open statement is undone. */
export async function unmatchLine(
  ctx: BankStatementContext,
  company: string,
  matchId: string,
): Promise<BankUnmatchOutcome> {
  const match = await ctx.repo.bankMatch(company, matchId);
  if (match === null) throw new DomainError("NOT_FOUND");
  const statement = await requiredStatement(ctx.repo, company, match.statementId);
  const reason = closedReason(statement);
  if (reason) return { status: "conflict", reason };
  if (match.rule === "adjustment" || match.rule === "correction")
    return { status: "conflict", reason: "reverse_required" };
  if (!match.valid) return { status: "conflict", reason: "not_valid" };
  await ctx.repo.insertBankUnmatch(company, matchId, ctx.tools.now());
  return { status: "unmatched" };
}
