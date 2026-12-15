import type {
  AccrualConfirm,
  AccrualConflict,
  AccrualConflictField,
  AccrualCreateConflict,
  AccrualCreateOutcome,
  AccrualIssue,
  AccrualKind,
  AccrualPath,
  AccrualPreview,
  AccrualPreviewResult,
  AccrualRequest,
} from "@erp/core/contracts/accrual";
import { accrualConfirmSchema, accrualRequestSchema } from "@erp/core/contracts/accrual-schema";
import { checkedShape } from "./costing-posting-command.ts";
import { requiredCostingCompany } from "./costing-posting-evaluate.ts";
import { turnoverFits } from "./accrual-capacity.ts";
import {
  accrualCommandKey,
  accrualId,
  accrualRequestFingerprint,
  accrualSettleFingerprint,
} from "./accrual-keys.ts";
import {
  AccrualRollback,
  type AccrualFacts,
  accrualIdsTaken,
  commitAccrualEntry,
  entryView,
  planAccrualEntry,
  plannedFacts,
} from "./accrual-plan.ts";
import type { AccrualContext } from "./accrual-repository.ts";
import {
  accrualAccountIssues,
  accrualDateOf,
  accrualFieldIssues,
  reversalDateOf,
} from "./accrual-validate.ts";

// FG32-B §4 (D1208 ②④): a new accrual's preview and its confirm. Both run in a write transaction
// and post A (and, on the paired path, R) the same way; the preview then rolls everything back.

const ACCRUAL_SCALE = 2;
type CreateConflict = AccrualConflict<AccrualCreateConflict>;
const conflict = (reason: AccrualCreateConflict, field?: AccrualConflictField): CreateConflict => ({
  status: "conflict",
  reason,
  ...(field ? { field } : {}),
});

interface CheckedAccrual {
  readonly request: AccrualRequest & { readonly kind: AccrualKind };
  readonly path: AccrualPath;
  readonly accrualDate: string;
  readonly reversalDate: string;
}
type CheckResult =
  | { readonly status: "ok"; readonly checked: CheckedAccrual }
  | { readonly status: "invalid"; readonly issues: readonly AccrualIssue[] }
  | CreateConflict;

/** §2 fields and the company's currency, then the §3 accounts. */
async function requestIssues(ctx: AccrualContext, company: string, request: AccrualRequest) {
  const fields = accrualFieldIssues(request);
  if ((await requiredCostingCompany(ctx.repo, company)).scale !== ACCRUAL_SCALE)
    fields.push({ path: "company", code: "currency_scale" });
  if (fields.length > 0 || request.kind === null) return fields;
  const accounts = await ctx.repo.accountsByCodes(company, [
    request.balanceAccount,
    request.plAccount,
  ]);
  const found = new Map(accounts.map((account) => [account.code, account]));
  return accrualAccountIssues(request.kind, request, found);
}

/** §4 ③: M must be open; M+1 open pairs R with A, missing or frozen leaves R pending. */
async function accrualPath(ctx: AccrualContext, company: string, period: string) {
  const month = await ctx.repo.period(company, period);
  if (month?.status !== "open") return conflict("period_closed", "period");
  const next = await ctx.repo.period(company, reversalDateOf(period).slice(0, 7));
  if (next?.status === "closed") return conflict("period_closed", "reversalPeriod");
  return next?.status === "open" ? "paired" : "pending";
}

/** §4 ②–⑤ in order: validation, periods, duplicate name, then turnover capacity. */
async function checkAccrual(
  ctx: AccrualContext,
  company: string,
  raw: AccrualRequest,
): Promise<CheckResult> {
  const issues = await requestIssues(ctx, company, raw);
  if (issues.length > 0 || raw.kind === null) return { status: "invalid", issues };
  const request = { ...raw, kind: raw.kind, name: raw.name.trim(), basis: raw.basis.trim() };
  const path = await accrualPath(ctx, company, request.period);
  if (typeof path !== "string") return path;
  if (await ctx.repo.accrualNameTaken(company, request.period, request.name))
    return conflict("duplicate");
  const turnover = await ctx.repo.journalTurnover(company);
  const reserve = await ctx.repo.accrualReserve(company, null);
  if (!turnoverFits(turnover, reserve, 2 * request.amountMinor))
    return conflict("turnover_exceeded", "amountMinor");
  const accrualDate = accrualDateOf(request.period);
  const reversalDate = reversalDateOf(request.period);
  return { status: "ok", checked: { request, path, accrualDate, reversalDate } };
}

/** Posts A, then on the paired path R reversing it; the fingerprint covers both plans. */
async function postAccrual(
  ctx: AccrualContext,
  company: string,
  id: string,
  checked: CheckedAccrual,
) {
  const facts: AccrualFacts = { id, ...checked.request };
  const date = checked.accrualDate;
  const accrual = await planAccrualEntry(ctx, company, facts, { role: "post", date });
  await commitAccrualEntry(ctx, accrual);
  const originalId = accrual.ids.journalId;
  const reversal =
    checked.path === "paired"
      ? await planAccrualEntry(ctx, company, facts, {
          ...{ role: "rev", date: checked.reversalDate, originalId },
        })
      : null;
  if (reversal) await commitAccrualEntry(ctx, reversal);
  const fingerprint = ctx.tools.hash([
    "accrual-preview-v1",
    accrualRequestFingerprint(ctx.tools.hash, checked.request),
    checked.path,
    plannedFacts(accrual),
    reversal && plannedFacts(reversal),
  ]);
  return { accrual, reversal, fingerprint };
}

/** The id a preview's rehearsal posts under; it never outlives the rollback. */
const rehearsalId = (ctx: AccrualContext, company: string) =>
  accrualId(ctx.tools.hash, company, ctx.tools.hash(["accrual-rehearsal-v1"]));

/** Run inside a write transaction, which always ends in an `AccrualRollback`. */
export async function rehearseAccrual(
  ctx: AccrualContext,
  company: string,
  request: AccrualRequest,
): Promise<never> {
  checkedShape(accrualRequestSchema, request);
  const result = await checkAccrual(ctx, company, request);
  if (result.status !== "ok") throw new AccrualRollback<AccrualPreviewResult>(result);
  const { checked } = result;
  const posted = await postAccrual(ctx, company, rehearsalId(ctx, company), checked);
  const preview: AccrualPreview = {
    path: checked.path,
    accrualDate: checked.accrualDate,
    reversalDate: checked.reversalDate,
    accrual: await entryView(ctx, company, posted.accrual),
    reversal: posted.reversal && (await entryView(ctx, company, posted.reversal)),
    fingerprint: posted.fingerprint,
  };
  throw new AccrualRollback<AccrualPreviewResult>({ status: "ok", preview });
}

/** Run inside the write transaction; a stale confirm rolls its journals back. */
export async function createAccrual(
  ctx: AccrualContext,
  company: string,
  confirm: AccrualConfirm,
): Promise<AccrualCreateOutcome> {
  checkedShape(accrualConfirmSchema, confirm);
  const { commandKey: clientKey, fingerprint, ...request } = confirm;
  const { hash } = ctx.tools;
  const commandKey = accrualCommandKey(hash, company, "create", clientKey);
  const id = accrualId(hash, company, commandKey);
  const requestFingerprint = accrualRequestFingerprint(hash, request);
  const committed = await ctx.repo.accrual(company, id);
  if (committed)
    return committed.fingerprint === requestFingerprint
      ? { status: "replayed", accrualId: id }
      : conflict("command_reused");
  const result = await checkAccrual(ctx, company, request);
  if (result.status !== "ok") return result;
  const { checked } = result;
  if (await accrualIdsTaken(ctx, company, id, ["post", "rev"])) return { status: "collision" };
  const posted = await postAccrual(ctx, company, id, checked);
  if (posted.fingerprint !== fingerprint)
    throw new AccrualRollback<AccrualCreateOutcome>(conflict("stale"));
  const createdAt = ctx.tools.now();
  await ctx.repo.insertAccrual(company, {
    ...checked.request,
    ...{ id, accrualDate: checked.accrualDate, reversalDate: checked.reversalDate },
    ...{ accrualEntryId: posted.accrual.ids.journalId, commandKey },
    ...{ fingerprint: requestFingerprint, createdAt },
  });
  if (posted.reversal)
    await ctx.repo.insertAccrualSettlement(company, {
      ...{ accrualId: id, outcome: "reversed", entryId: posted.reversal.ids.journalId },
      commandKey: accrualCommandKey(hash, company, "auto", id),
      fingerprint: accrualSettleFingerprint(hash, company, id, "rev", null),
      createdAt,
    });
  return { status: "created", accrualId: id };
}
