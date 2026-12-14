import type {
  DeferralPeriodCommand,
  DeferralPeriodOutcome,
  DeferralPeriodReceipt,
} from "@erp/core/contracts/deferral-schedule";
import {
  commandFingerprint,
  entryIdsTaken,
  entryPreview,
  lineOf,
  periodConfirm,
  periodNotFound,
  planEntry,
  scheduleAt,
} from "./deferral-entry.ts";
import { deferralCommandKey } from "./deferral-keys.ts";
import type { DeferralContext, DeferralReversalRow } from "./deferral-schedule-repository.ts";
import type { DeferralLineStatus, DeferralScheduleStatus } from "./deferral-schedule-status.ts";

// FG32-A §7 (D1197): reversing a period's DEFER journal through the journal's own `reverse`,
// dated as the journal it reverses. Only the latest standing posting may go, so the posted
// periods stay contiguous; a reversed source (§4a) does not stop it.

type Conflict = Extract<DeferralPeriodOutcome, { status: "conflict" }>;
const conflict = (reason: Conflict["reason"]): Conflict => ({ status: "conflict", reason });

const receiptOf = (row: DeferralReversalRow): DeferralPeriodReceipt => ({
  scheduleId: row.scheduleId,
  period: row.period,
  attempt: row.attempt,
  entryId: row.reversalEntryId,
});

async function replayed(
  ctx: DeferralContext,
  company: string,
  commandKey: string,
  target: { readonly scheduleId: string; readonly period: string },
): Promise<DeferralPeriodOutcome | null> {
  const row = await ctx.repo.deferralReversalByCommand(company, commandKey);
  if (!row) return null;
  if (row.scheduleId !== target.scheduleId || row.period !== target.period)
    return conflict("command_reused");
  return { status: "replayed", receipt: receiptOf(row) };
}

/** §7: a period reversed already, a later standing posting, or a period no longer open. */
function reverseRefusal(
  status: DeferralScheduleStatus,
  target: DeferralLineStatus,
  periodStatus: string | undefined,
): Conflict | null {
  if (!target.standing)
    return conflict(target.postings.length > 0 ? "already_reversed" : "reverse_order");
  const latest = status.lines.filter((line) => line.standing).at(-1);
  if (latest !== target) return conflict("reverse_order");
  return periodStatus === "open" ? null : conflict("period_closed");
}

export async function reverseDeferralPeriod(
  ctx: DeferralContext,
  company: string,
  target: { readonly scheduleId: string; readonly period: string },
  command: DeferralPeriodCommand,
): Promise<DeferralPeriodOutcome> {
  const confirm = periodConfirm(command);
  const commandKey =
    confirm && deferralCommandKey(ctx.tools.hash, company, "rev", confirm.commandKey);
  const replay = commandKey && (await replayed(ctx, company, commandKey, target));
  if (replay) return replay;
  const { schedule, status, statuses } = await scheduleAt(ctx, company, target.scheduleId);
  const line = lineOf(status, target.period);
  if (!line) return periodNotFound;
  const standing = line.standing;
  const original = standing?.accountingDate.slice(0, 7);
  const refusal = reverseRefusal(status, line, original && statuses.get(original));
  if (refusal || !standing) return refusal ?? conflict("reverse_order");
  const key = { ...target, attempt: standing.attempt, role: "rev" as const };
  const date = standing.accountingDate;
  const planned = await planEntry(ctx, company, key, {
    schedule,
    date,
    originalId: standing.entryId,
  });
  if (!confirm || !commandKey) return entryPreview(ctx, company, planned, line.line.amountMinor);
  if (planned.fingerprint !== confirm.fingerprint) return conflict("stale");
  if (await entryIdsTaken(ctx, company, planned)) return { status: "collision" };
  await ctx.journals.commit(ctx.repo, planned.preview, planned.ids.receiptKey);
  const row: DeferralReversalRow = {
    ...{ scheduleId: target.scheduleId, period: target.period, attempt: standing.attempt },
    ...{ reversalEntryId: planned.ids.journalId, commandKey },
    fingerprint: commandFingerprint(ctx, company, key),
    createdAt: ctx.tools.now(),
  };
  await ctx.repo.insertDeferralReversal(company, row);
  return { status: "created", receipt: receiptOf(row) };
}
