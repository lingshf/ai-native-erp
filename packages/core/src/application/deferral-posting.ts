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
import type { DeferralContext, DeferralPostingRow } from "./deferral-schedule-repository.ts";
import type { DeferralLineStatus, DeferralScheduleStatus } from "./deferral-schedule-status.ts";
import { periodEndDate } from "./deferral-split.ts";

// FG32-A §6 / §4a (D1197): posting one period of a schedule. A confirm runs in one write
// transaction in the §6 order: a committed command replays first, then the source is checked,
// and only then the fingerprint and every other check, so a source reversed after the preview
// answers `source_reversed`, never `stale`.

type Conflict = Extract<DeferralPeriodOutcome, { status: "conflict" }>;
const conflict = (reason: Conflict["reason"], period?: string): Conflict => ({
  status: "conflict",
  reason,
  ...(period ? { period } : {}),
});

const receiptOf = (row: DeferralPostingRow): DeferralPeriodReceipt => ({
  scheduleId: row.scheduleId,
  period: row.period,
  attempt: row.attempt,
  entryId: row.entryId,
});

/** §6 ①: the same key answers with what it wrote; on another schedule or period it is reused. */
async function replayed(
  ctx: DeferralContext,
  company: string,
  commandKey: string,
  target: { readonly scheduleId: string; readonly period: string },
): Promise<DeferralPeriodOutcome | null> {
  const row = await ctx.repo.deferralPostingByCommand(company, commandKey);
  if (!row) return null;
  if (row.scheduleId !== target.scheduleId || row.period !== target.period)
    return conflict("command_reused");
  return { status: "replayed", receipt: receiptOf(row) };
}

/** §6: the refusals that leave the ledger as it is, in the order the task book lists them. */
function postRefusal(status: DeferralScheduleStatus, target: DeferralLineStatus): Conflict | null {
  if (target.state === "zero") return conflict("nothing_to_post");
  if (target.state === "posted") return conflict("already_posted");
  if (status.nextPeriod !== null && status.nextPeriod < target.line.period)
    return conflict("out_of_order", status.nextPeriod);
  if (target.state === "notDue" || target.state === "periodNotOpen")
    return conflict("period_closed");
  return null;
}

export async function postDeferralPeriod(
  ctx: DeferralContext,
  company: string,
  target: { readonly scheduleId: string; readonly period: string },
  command: DeferralPeriodCommand,
): Promise<DeferralPeriodOutcome> {
  const confirm = periodConfirm(command);
  const commandKey =
    confirm && deferralCommandKey(ctx.tools.hash, company, "post", confirm.commandKey);
  const replay = commandKey && (await replayed(ctx, company, commandKey, target));
  if (replay) return replay;
  const { schedule, status } = await scheduleAt(ctx, company, target.scheduleId);
  const line = lineOf(status, target.period);
  if (!line) return periodNotFound;
  if (schedule.sourceReversed) return conflict("source_reversed");
  const refusal = postRefusal(status, line);
  if (refusal) return refusal;
  const key = { ...target, attempt: line.postings.length + 1, role: "post" as const };
  const { amountMinor } = line.line;
  const date = periodEndDate(target.period);
  const planned = await planEntry(ctx, company, key, { schedule, date, amountMinor });
  if (!confirm || !commandKey) return entryPreview(ctx, company, planned, amountMinor);
  if (planned.fingerprint !== confirm.fingerprint) return conflict("stale");
  if (await entryIdsTaken(ctx, company, planned)) return { status: "collision" };
  await ctx.journals.commit(ctx.repo, planned.preview, planned.ids.receiptKey);
  const row: DeferralPostingRow = {
    ...{ scheduleId: target.scheduleId, period: target.period, attempt: key.attempt },
    ...{ entryId: planned.ids.journalId, accountingDate: date, commandKey },
    fingerprint: commandFingerprint(ctx, company, key),
    createdAt: ctx.tools.now(),
  };
  await ctx.repo.insertDeferralPosting(company, row);
  return { status: "created", receipt: receiptOf(row) };
}
