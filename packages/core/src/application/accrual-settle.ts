import type {
  AccrualConflictField,
  AccrualOutcome,
  AccrualSettleCommand,
  AccrualSettleConflict,
  AccrualSettleReceipt,
  AccrualSettleResult,
} from "@erp/core/contracts/accrual";
import {
  accrualSettleCommandSchema,
  accrualSettlePreviewSchema,
} from "@erp/core/contracts/accrual-schema";
import { DomainError } from "@erp/core/domain";
import { turnoverFits } from "./accrual-capacity.ts";
import { accrualCommandKey, accrualSettleFingerprint } from "./accrual-keys.ts";
import {
  AccrualRollback,
  accrualIdsTaken,
  commitAccrualEntry,
  entryView,
  planAccrualEntry,
  plannedFacts,
} from "./accrual-plan.ts";
import type { AccrualContext, StoredAccrual } from "./accrual-repository.ts";
import { checkedShape } from "./costing-posting-command.ts";

// FG32-B §4 D1209 ②③: settling a pending accrual — R reverses A on the first day of M+1, V voids
// it on A's own date. Both go through A's correction chain; nothing about them is editable.

type SettleConflict = Extract<AccrualSettleResult, { status: "conflict" }>;
const conflict = (
  reason: AccrualSettleConflict,
  extra: { readonly field?: AccrualConflictField; readonly outcome?: AccrualOutcome } = {},
): SettleConflict => ({ status: "conflict", reason, ...extra });

const roleOf = { reversed: "rev", voided: "void" } as const;
const dateOf = (accrual: StoredAccrual, outcome: AccrualOutcome) =>
  outcome === "reversed" ? accrual.reversalDate : accrual.accrualDate;

async function requiredAccrual(ctx: AccrualContext, company: string, id: string) {
  const accrual = await ctx.repo.accrual(company, id);
  if (!accrual) throw new DomainError("NOT_FOUND");
  return accrual;
}

/** `already_settled`, then the period the journal is dated in, then capacity (D1210). */
async function settleRefusal(
  ctx: AccrualContext,
  company: string,
  accrual: StoredAccrual,
  outcome: AccrualOutcome,
): Promise<SettleConflict | null> {
  if (accrual.settlement)
    return conflict("already_settled", { outcome: accrual.settlement.outcome });
  const field = outcome === "reversed" ? "reversalPeriod" : "period";
  const period = await ctx.repo.period(company, dateOf(accrual, outcome).slice(0, 7));
  if (period?.status !== "open") return conflict("period_closed", { field });
  const turnover = await ctx.repo.journalTurnover(company);
  const reserve = await ctx.repo.accrualReserve(company, accrual.accrualEntryId);
  return turnoverFits(turnover, reserve, accrual.amountMinor)
    ? null
    : conflict("turnover_exceeded", { field: "amountMinor" });
}

/** Posts R or V reversing A; the fingerprint covers its date and lines. */
async function postSettlement(
  ctx: AccrualContext,
  company: string,
  accrual: StoredAccrual,
  outcome: AccrualOutcome,
) {
  const planned = await planAccrualEntry(ctx, company, accrual, {
    role: roleOf[outcome],
    date: dateOf(accrual, outcome),
    originalId: accrual.accrualEntryId,
  });
  await commitAccrualEntry(ctx, planned);
  const fingerprint = ctx.tools.hash(["accrual-settle-v1", outcome, plannedFacts(planned)]);
  return { planned, fingerprint };
}

/** Run inside a write transaction, which always ends in an `AccrualRollback`. */
export async function rehearseSettlement(
  ctx: AccrualContext,
  company: string,
  target: { readonly id: string; readonly outcome: AccrualOutcome },
  body: unknown,
): Promise<never> {
  checkedShape(accrualSettlePreviewSchema, body);
  const accrual = await requiredAccrual(ctx, company, target.id);
  const refusal = await settleRefusal(ctx, company, accrual, target.outcome);
  if (refusal) throw new AccrualRollback<AccrualSettleResult>(refusal);
  const { planned, fingerprint } = await postSettlement(ctx, company, accrual, target.outcome);
  const view = await entryView(ctx, company, planned);
  const preview = { ...view, outcome: target.outcome, fingerprint };
  throw new AccrualRollback<AccrualSettleResult>({ status: "preview", preview });
}

interface SettleKey {
  /** The stored command key (64 hex digits). */
  readonly commandKey: string;
  /** The preview's fingerprint; null for the period opening's automatic R (§4 D1209 ②). */
  readonly fingerprint: string | null;
}

const settleCommandFingerprint = (
  ctx: AccrualContext,
  company: string,
  target: { readonly id: string; readonly outcome: AccrualOutcome },
  key: SettleKey,
) =>
  accrualSettleFingerprint(
    ctx.tools.hash,
    company,
    target.id,
    roleOf[target.outcome],
    key.fingerprint,
  );

async function replayed(
  ctx: AccrualContext,
  company: string,
  target: { readonly id: string; readonly outcome: AccrualOutcome },
  key: SettleKey,
): Promise<AccrualSettleResult | null> {
  const row = await ctx.repo.accrualSettlementByCommand(company, key.commandKey);
  if (!row) return null;
  const asked = settleCommandFingerprint(ctx, company, target, key);
  const accrual = row.fingerprint === asked && (await ctx.repo.accrual(company, row.accrualId));
  if (!accrual) return conflict("command_reused");
  const receipt = { accrualId: row.accrualId, outcome: row.outcome, entryId: row.entryId };
  return { status: "replayed", receipt: { ...receipt, date: dateOf(accrual, row.outcome) } };
}

/** Run inside the write transaction; a stale confirm rolls its journal back. */
export async function settleAccrual(
  ctx: AccrualContext,
  company: string,
  target: { readonly id: string; readonly outcome: AccrualOutcome },
  key: SettleKey,
): Promise<AccrualSettleResult> {
  const replay = await replayed(ctx, company, target, key);
  if (replay) return replay;
  const accrual = await requiredAccrual(ctx, company, target.id);
  const refusal = await settleRefusal(ctx, company, accrual, target.outcome);
  if (refusal) return refusal;
  const role = roleOf[target.outcome];
  if (await accrualIdsTaken(ctx, company, accrual.id, [role])) return { status: "collision" };
  const { planned, fingerprint } = await postSettlement(ctx, company, accrual, target.outcome);
  if (key.fingerprint !== null && key.fingerprint !== fingerprint)
    throw new AccrualRollback<AccrualSettleResult>(conflict("stale"));
  const entryId = planned.ids.journalId;
  await ctx.repo.insertAccrualSettlement(company, {
    ...{ accrualId: accrual.id, outcome: target.outcome, entryId, commandKey: key.commandKey },
    fingerprint: settleCommandFingerprint(ctx, company, target, key),
    createdAt: ctx.tools.now(),
  });
  const receipt: AccrualSettleReceipt = {
    ...{ accrualId: accrual.id, outcome: target.outcome, entryId },
    date: dateOf(accrual, target.outcome),
  };
  return { status: "created", receipt };
}

/** The client's confirm: its key is named by company and role (D1049 ⑥). */
export function clientSettleKey(
  ctx: AccrualContext,
  company: string,
  outcome: AccrualOutcome,
  command: AccrualSettleCommand,
): SettleKey {
  checkedShape(accrualSettleCommandSchema, command);
  const role = roleOf[outcome];
  const commandKey = accrualCommandKey(ctx.tools.hash, company, role, command.commandKey);
  return { commandKey, fingerprint: command.fingerprint };
}

/** §4 D1209 ②: the period opening's R, keyed by the accrual so a retry never posts twice. */
export const autoSettleKey = (ctx: AccrualContext, company: string, id: string): SettleKey => ({
  commandKey: accrualCommandKey(ctx.tools.hash, company, "auto", id),
  fingerprint: null,
});
