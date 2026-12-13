import { DomainError } from "@erp/core/domain";
import type {
  BankAdjustmentConfirm,
  BankAdjustmentOutcome,
  BankAdjustmentRequest,
  BankPostingRefusal,
} from "@erp/core/contracts/bank-closing";
import { bankAdjustmentConfirmSchema } from "@erp/core/contracts/bank-closing";
import { type PlannedAdjustment, planAdjustment, requestFacts } from "./bank-adjustment-plan.ts";
import type { BankAdjustmentMatchRow } from "./bank-adjustment-repository.ts";
import { adjustmentDate, correctionMinor, counterRefusal } from "./bank-adjustment-rules.ts";
import { closedReason, matchScope, requiredLine, today } from "./bank-match-commands.ts";
import type { BankMatchScope } from "./bank-match-repository.ts";
import { dayGap, MATCH_WINDOW_DAYS, type MatchCandidate } from "./bank-matching.ts";
import {
  type BankPostingContext,
  bankIdsTaken,
  bankJournalIds,
  wirePreview,
} from "./bank-posting.ts";
import type { BankStatementLineRow } from "./bank-statement-repository.ts";
import { requiredStatement } from "./bank-statement-shared.ts";
import { checkedShape } from "./costing-posting-command.ts";
import { v4shape } from "./costing-posting-keys.ts";

// FG26-C §6: a bank-initiated adjustment (fee, interest, other) or a 1-cent correction of a
// voucher. Each posts one BANK entry and matches the line to it in the same write.

type Evaluated = { readonly planned: PlannedAdjustment } | BankPostingRefusal;
type OpenLine = { readonly line: BankStatementLineRow; readonly scope: BankMatchScope };
type CorrectedVoucher = { readonly voucher: MatchCandidate; readonly correction: number };

/** The line still awaits its match: open statement, no valid match, no standing BANK entry. */
async function openLine(
  ctx: BankPostingContext,
  company: string,
  request: BankAdjustmentRequest,
): Promise<OpenLine | BankPostingRefusal> {
  const statement = await requiredStatement(ctx.repo, company, request.statementId);
  const reason = closedReason(statement);
  if (reason) return { status: "conflict", reason } as const;
  const line = await requiredLine(ctx.repo, company, statement.id, request.lineNo);
  const matches = await ctx.repo.validBankMatches(company, statement.id);
  if (matches.some((match) => match.lineNo === line.lineNo))
    return { status: "conflict", reason: "already_matched" } as const;
  const adjustments = await ctx.repo.liveBankAdjustments(company, statement.id, line.lineNo);
  if (adjustments.length > 0)
    return { status: "conflict", reason: "reverse_required", adjustments } as const;
  return { line, scope: await matchScope(ctx.repo, company, statement) };
}

/** §6: the corrected voucher is a candidate whose amount is one cent off the line. */
async function correctedVoucher(
  ctx: BankPostingContext,
  company: string,
  scope: BankMatchScope,
  voucher: NonNullable<BankAdjustmentRequest["voucher"]>,
  line: BankStatementLineRow,
): Promise<CorrectedVoucher | BankPostingRefusal> {
  const { entryId, journalLineNo } = voucher;
  const found = await ctx.repo.bankJournalLine(company, scope.accountCode, entryId, journalLineNo);
  if (found === null) throw new DomainError("NOT_FOUND");
  const { candidate, line: journalLine } = found;
  if (!candidate || journalLine.date < scope.reconcileFrom || journalLine.date > today(ctx))
    return { status: "conflict", reason: "not_candidate" } as const;
  const correction = correctionMinor(line.amountMinor, journalLine.amountMinor);
  if (correction === null) return { status: "invalid", reason: "correction_amount" } as const;
  return { voucher: journalLine, correction };
}

async function evaluate(
  ctx: BankPostingContext,
  company: string,
  request: BankAdjustmentRequest,
): Promise<Evaluated> {
  const isCorrection = request.kind === "correction";
  if (isCorrection !== (request.voucher !== undefined)) throw new DomainError("INVALID_INPUT");
  const open = await openLine(ctx, company, request);
  if ("status" in open) return open;
  const { line, scope } = open;
  const counter = await ctx.repo.account(company, request.counterAccount);
  if (counter === null) throw new DomainError("INVALID_INPUT");
  const counterReason = counterRefusal(counter, request.kind, line.amountMinor, scope.accountCode);
  if (counterReason) return { status: "invalid", reason: counterReason };
  const corrected = request.voucher
    ? await correctedVoucher(ctx, company, scope, request.voucher, line)
    : null;
  if (corrected && "status" in corrected) return corrected;
  const dated = await adjustmentDate(ctx.repo, company, line.date, request.date);
  if ("reason" in dated) return { status: "invalid", reason: dated.reason };
  const gap = Math.max(
    dayGap(dated.date, line.date),
    corrected ? dayGap(corrected.voucher.date, line.date) : 0,
  );
  if (gap > MATCH_WINDOW_DAYS && request.confirmCrossPeriod !== true)
    return { status: "invalid", reason: "cross_period_unconfirmed" };
  return {
    planned: await planAdjustment(ctx, company, request, {
      line,
      scope,
      counter: counter.code,
      date: dated.date,
      dayGap: gap,
      signedMinor: corrected?.correction ?? line.amountMinor,
      voucher: corrected?.voucher ?? null,
    }),
  };
}

export async function previewAdjustment(
  ctx: BankPostingContext,
  company: string,
  request: BankAdjustmentRequest,
): Promise<BankAdjustmentOutcome> {
  const evaluated = await evaluate(ctx, company, request);
  if (!("planned" in evaluated)) return evaluated;
  const { preview, fingerprint, date, dayGap: gap } = evaluated.planned;
  return {
    status: "preview",
    preview: await wirePreview(ctx, company, preview, { date, dayGap: gap, fingerprint }),
  };
}

/** The command's own identity: a retry with the same key and facts replays its receipt. */
function adjustmentCommand(
  ctx: BankPostingContext,
  company: string,
  confirm: BankAdjustmentConfirm,
) {
  const { commandKey, fingerprint: _preview, approve: _approve, ...request } = confirm;
  const named = (role: string) => v4shape(ctx.tools.hash([role, company, commandKey]));
  return {
    request,
    adjustmentId: named("bank-adjustment-id-v1"),
    matchId: named("bank-adjustment-match-id-v1"),
    fingerprint: ctx.tools.hash([
      "bank-adjustment-command-v1",
      company,
      commandKey,
      ...requestFacts(request),
    ]),
  };
}

/** Run inside the write transaction: replay first, then evaluate, the stale check and the writes. */
export async function confirmAdjustment(
  ctx: BankPostingContext,
  company: string,
  confirm: BankAdjustmentConfirm,
): Promise<BankAdjustmentOutcome> {
  checkedShape(bankAdjustmentConfirmSchema, confirm);
  const command = adjustmentCommand(ctx, company, confirm);
  const stored = await ctx.repo.bankAdjustment(company, command.adjustmentId);
  if (stored) {
    if (stored.fingerprint !== command.fingerprint)
      return { status: "conflict", reason: "command_reused" };
    const receipt = { adjustmentId: stored.id, entryId: stored.entryId, match: stored.match };
    return { status: "replayed", receipt };
  }
  if (confirm.approve !== true) return { status: "invalid", reason: "approval_required" };
  const evaluated = await evaluate(ctx, company, command.request);
  if (!("planned" in evaluated)) return evaluated;
  const { planned } = evaluated;
  if (planned.fingerprint !== confirm.fingerprint) return { status: "conflict", reason: "stale" };
  const ids = bankJournalIds(ctx.tools.hash, company, planned.key);
  const sourceRef = planned.preview.plan.sourceRef;
  if (await bankIdsTaken(ctx, company, { ...ids, sourceRef }))
    return { status: "conflict", reason: "stale" };
  await ctx.journals.commit(ctx.repo, planned.preview, ids.receiptKey);
  const { statementId, lineNo, kind, counterAccount } = command.request;
  await ctx.repo.insertBankAdjustment(company, {
    ...{ id: command.adjustmentId, statementId, lineNo, kind, counterAccount },
    entryId: ids.journalId,
    fingerprint: command.fingerprint,
  });
  const match = matchRow(ctx, command.matchId, command.request, ids.journalId, planned);
  await ctx.repo.insertBankAdjustmentMatch(company, match);
  return {
    status: "created",
    receipt: {
      adjustmentId: command.adjustmentId,
      entryId: ids.journalId,
      match: {
        id: match.id,
        rule: match.rule,
        entryId: match.voucher?.entryId ?? null,
        journalLineNo: match.voucher?.journalLineNo ?? null,
        dayGap: match.dayGap,
      },
    },
  };
}

function matchRow(
  ctx: BankPostingContext,
  id: string,
  request: BankAdjustmentRequest,
  adjustmentEntryId: string,
  planned: PlannedAdjustment,
): BankAdjustmentMatchRow {
  const { voucher } = planned;
  return {
    id,
    statementId: request.statementId,
    lineNo: request.lineNo,
    rule: voucher ? "correction" : "adjustment",
    voucher: voucher ? { entryId: voucher.entryId, journalLineNo: voucher.lineNo } : null,
    adjustmentEntryId,
    dayGap: planned.dayGap,
    crossPeriodConfirmed: planned.dayGap > MATCH_WINDOW_DAYS,
    createdAt: ctx.tools.now(),
  };
}
