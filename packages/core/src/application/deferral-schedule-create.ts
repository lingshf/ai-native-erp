import type {
  DeferralCreateOutcome,
  DeferralIssue,
  DeferralKind,
  DeferralMethod,
  DeferralPreviewResult,
  DeferralScheduleConfirm,
  DeferralScheduleRequest,
  DeferralSourceQuota,
} from "@erp/core/contracts/deferral-schedule";
import {
  deferralScheduleConfirmSchema,
  deferralScheduleRequestSchema,
} from "@erp/core/contracts/deferral-schedule-schema";
import type { Account } from "@erp/core/domain";
import { checkedShape } from "./costing-posting-command.ts";
import { requiredCostingCompany } from "./costing-posting-evaluate.ts";
import {
  deferralCommandKey,
  deferralRequestFingerprint,
  deferralScheduleId,
} from "./deferral-keys.ts";
import type { DeferralContext } from "./deferral-schedule-repository.ts";
import { deferralComparison } from "./deferral-schedule-status.ts";
import { deferralAccountIssues, deferralFieldIssues } from "./deferral-schedule-validate.ts";
import { checkDeferralSource } from "./deferral-source.ts";
import { splitDeferral } from "./deferral-split.ts";

// FG32-A §2–§5 (D1197): a new schedule's preview and its save. The confirm runs in one write
// transaction: a committed command answers first, then every check of the preview runs again,
// the source quota included, so two schedules can never both take the last of a source.

const SCHEDULE_SCALE = 2;
interface CheckedSchedule {
  readonly kind: DeferralKind;
  readonly method: DeferralMethod;
  readonly source: DeferralSourceQuota;
  readonly accounts: readonly Account[];
}
type CheckResult =
  | { readonly status: "ok"; readonly checked: CheckedSchedule }
  | Extract<DeferralPreviewResult, { status: "invalid" }>;

const invalid = (issues: readonly DeferralIssue[], source?: DeferralSourceQuota): CheckResult => ({
  status: "invalid",
  issues,
  ...(source ? { source } : {}),
});

/** §2 fields, the company's currency, §3 accounts, then the §4 source, stopping at the first group. */
async function checkSchedule(
  ctx: DeferralContext,
  company: string,
  request: DeferralScheduleRequest,
): Promise<CheckResult> {
  const fields = deferralFieldIssues(request);
  if ((await requiredCostingCompany(ctx.repo, company)).scale !== SCHEDULE_SCALE)
    fields.push({ path: "company", code: "currency_scale" });
  const { kind, method } = request;
  if (fields.length > 0 || kind === null || method === null) return invalid(fields);
  const codes = [request.balanceAccount, request.plAccount];
  const accounts = await ctx.repo.accountsByCodes(company, codes);
  const found = new Map(accounts.map((account) => [account.code, account]));
  const accountIssues = deferralAccountIssues(kind, request, found);
  if (accountIssues.length > 0) return invalid(accountIssues);
  const source = await checkDeferralSource(ctx.repo, company, { ...request, kind });
  if (source.status === "invalid") return invalid([source.issue], source.source);
  return { status: "ok", checked: { kind, method, source: source.source, accounts } };
}

/** The request plus the revisions of its accounts: what a confirm must still see unchanged. */
function previewFingerprint(
  ctx: DeferralContext,
  request: DeferralScheduleRequest,
  accounts: readonly Account[],
): string {
  const revisions = accounts.map((account) => [account.code, account.revision]);
  const facts = deferralRequestFingerprint(ctx.tools.hash, request);
  return ctx.tools.hash(["deferral-schedule-preview-v1", facts, revisions]);
}

export async function previewDeferralSchedule(
  ctx: DeferralContext,
  company: string,
  request: DeferralScheduleRequest,
): Promise<DeferralPreviewResult> {
  checkedShape(deferralScheduleRequestSchema, request);
  const result = await checkSchedule(ctx, company, request);
  if (result.status === "invalid") return result;
  const { method, source, accounts } = result.checked;
  const { totalMinor, startDate, endDate } = request;
  const slots = splitDeferral(totalMinor, method, startDate, endDate);
  return {
    status: "ok",
    preview: {
      periods: slots.map(({ period, days, amountMinor }) => ({ period, days, amountMinor })),
      comparison: deferralComparison(totalMinor, startDate, endDate),
      source,
      fingerprint: previewFingerprint(ctx, request, accounts),
    },
  };
}

/** Run inside the write transaction. */
export async function createDeferralSchedule(
  ctx: DeferralContext,
  company: string,
  confirm: DeferralScheduleConfirm,
): Promise<DeferralCreateOutcome> {
  checkedShape(deferralScheduleConfirmSchema, confirm);
  const { commandKey: clientKey, fingerprint, ...request } = confirm;
  const { hash } = ctx.tools;
  const commandKey = deferralCommandKey(hash, company, "create", clientKey);
  const scheduleId = deferralScheduleId(hash, company, commandKey);
  const requestFingerprint = deferralRequestFingerprint(hash, request);
  const committed = await ctx.repo.deferralSchedule(company, scheduleId);
  if (committed)
    return committed.fingerprint === requestFingerprint
      ? { status: "replayed", scheduleId }
      : { status: "conflict", reason: "command_reused" };
  const result = await checkSchedule(ctx, company, request);
  if (result.status === "invalid") return { status: "invalid", issues: result.issues };
  const { kind, method, accounts } = result.checked;
  if (previewFingerprint(ctx, request, accounts) !== fingerprint)
    return { status: "conflict", reason: "stale" };
  const slots = splitDeferral(request.totalMinor, method, request.startDate, request.endDate);
  const row = {
    ...request,
    id: scheduleId,
    kind,
    method,
    name: request.name.trim(),
    periodCount: slots.length,
    commandKey,
    fingerprint: requestFingerprint,
    createdAt: ctx.tools.now(),
  };
  const lines = slots.map(({ seq, period, weight, amountMinor }) => ({
    seq,
    period,
    weight,
    amountMinor,
  }));
  await ctx.repo.insertDeferralSchedule(company, row, lines);
  return { status: "created", scheduleId };
}
