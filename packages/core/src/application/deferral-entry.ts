import type {
  DeferralEntryPreview,
  DeferralKind,
  DeferralPeriodCommand,
  DeferralPeriodOutcome,
} from "@erp/core/contracts/deferral-schedule";
import { deferralPeriodCommandSchema } from "@erp/core/contracts/deferral-schedule-schema";
import { DomainError, type JournalDraft, formatMinor } from "@erp/core/domain";
import { checkedShape } from "./costing-posting-command.ts";
import {
  type DeferralEntryKey,
  deferralEntryFingerprint,
  deferralEntryIds,
  deferralSourceRef,
} from "./deferral-keys.ts";
import type {
  DeferralContext,
  DeferralScheduleScope,
  StoredDeferralSchedule,
} from "./deferral-schedule-repository.ts";
import { type DeferralScheduleStatus, scheduleStatus } from "./deferral-schedule-status.ts";
import type { JournalPreview } from "./journals.ts";

// FG32-A §6 / §7 (D1197): what posting a period and reversing it share — the command read from
// the request, the DEFER draft, its plan and preview, and the id collision check.

/** With `approve: true` the request confirms and must then carry its key and fingerprint. */
export function periodConfirm(command: DeferralPeriodCommand) {
  checkedShape(deferralPeriodCommandSchema, command);
  if (command.approve !== true) return null;
  const { commandKey, fingerprint } = command;
  if (commandKey === undefined || fingerprint === undefined) throw new DomainError("INVALID_INPUT");
  return { commandKey, fingerprint };
}

/** The schedule and its status, read for one of its periods; a missing schedule is 404. */
export async function scheduleAt(ctx: DeferralContext, company: string, scheduleId: string) {
  const found = await scheduleIfAny(ctx.repo, company, scheduleId);
  if (!found) throw new DomainError("NOT_FOUND");
  return found;
}

/** The schedule with its period statuses, or null when the company has no such schedule. */
export async function scheduleIfAny(
  repo: DeferralScheduleScope,
  company: string,
  scheduleId: string,
) {
  const schedule = await repo.deferralSchedule(company, scheduleId);
  if (!schedule) return null;
  const first = schedule.lines[0]?.period ?? "";
  const last = schedule.lines.at(-1)?.period ?? "";
  const statuses = await repo.deferralPeriodStatuses(company, first, last);
  return { schedule, status: scheduleStatus(schedule, statuses), statuses };
}
export const periodNotFound: DeferralPeriodOutcome = { status: "periodNotFound" };
export const lineOf = (status: DeferralScheduleStatus, period: string) =>
  status.lines.find((line) => line.line.period === period);

/** §6: prepaid moves the cost out of the prepayment; deferred moves revenue out of the liability. */
function postingLines(schedule: StoredDeferralSchedule, amountMinor: number) {
  const amount = formatMinor(amountMinor, 2);
  const line = (account: string, debit: string, credit: string) => ({
    ...{ account, debit, credit, dimensions: {}, suspense: null },
  });
  const sides: Record<DeferralKind, readonly [string, string]> = {
    prepaid: [schedule.plAccount, schedule.balanceAccount],
    deferred: [schedule.balanceAccount, schedule.plAccount],
  };
  const [debit, credit] = sides[schedule.kind];
  return [line(debit, amount, ""), line(credit, "", amount)];
}

export interface PlannedEntry {
  readonly key: DeferralEntryKey;
  readonly ids: ReturnType<typeof deferralEntryIds>;
  readonly preview: JournalPreview;
  readonly fingerprint: string;
}
/** The DEFER journal of one entry: a two-line posting, or the reversal of `originalId`. */
export async function planEntry(
  ctx: DeferralContext,
  company: string,
  key: DeferralEntryKey,
  entry: { readonly schedule: StoredDeferralSchedule; readonly date: string } & (
    | { readonly amountMinor: number }
    | { readonly originalId: string }
  ),
): Promise<PlannedEntry> {
  const ids = deferralEntryIds(ctx.tools.hash, company, key);
  const reversing = "originalId" in entry;
  const { date } = entry;
  const draft: JournalDraft = {
    ...{ id: ids.journalId, revision: 0, sourceRef: deferralSourceRef(key), date },
    ...{ documentDate: date, taxDate: date, memo: entry.schedule.name, kind: "normal" },
    operation: reversing ? "reverse" : "journal",
    originalId: reversing ? entry.originalId : null,
    headerDimensions: {},
    lines: reversing ? [] : postingLines(entry.schedule, entry.amountMinor),
  };
  const preview = await ctx.journals.adapter("DEFER").plan(ctx.repo, company, draft, []);
  const fingerprint = deferralEntryFingerprint(ctx.tools.hash, key, preview.fingerprint);
  return { key, ids, preview, fingerprint };
}

/** The planned lines with each account's name, as the preview layer shows them. */
export async function entryPreview(
  ctx: DeferralContext,
  company: string,
  planned: PlannedEntry,
  amountMinor: number,
): Promise<DeferralPeriodOutcome> {
  const lines = planned.preview.plan.journals.flatMap((journal) => journal.lines);
  const codes = [...new Set(lines.map((line) => line.account))];
  const accounts = await ctx.repo.accountsByCodes(company, codes);
  const names = new Map(accounts.map((account) => [account.code, account.name]));
  const preview: DeferralEntryPreview = {
    period: planned.key.period,
    date: planned.preview.plan.date,
    sourceRef: planned.preview.plan.sourceRef,
    amountMinor,
    lines: lines.map((line) => ({
      account: line.account,
      name: names.get(line.account) ?? "",
      debitMinor: line.debit,
      creditMinor: line.credit,
    })),
    fingerprint: planned.fingerprint,
  };
  return { status: "preview", preview };
}

/** §6: a derived id already taken is reported, never overwritten or retried. */
export async function entryIdsTaken(ctx: DeferralContext, company: string, planned: PlannedEntry) {
  const { journalId, receiptKey } = planned.ids;
  return (
    (await ctx.repo.journalReceipt(company, receiptKey)) !== null ||
    (await ctx.repo.journalEntry(company, journalId)) !== null ||
    (await ctx.repo.journalSourceExists(company, planned.preview.plan.sourceRef))
  );
}

/** What a stored posting or reversal row remembers of its command: the entry it asked for. */
export const commandFingerprint = (ctx: DeferralContext, company: string, key: DeferralEntryKey) =>
  ctx.tools.hash(["deferral-period-command-v1", company, key.scheduleId, key.period, key.role]);
