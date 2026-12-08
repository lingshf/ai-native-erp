import { DomainError } from "@erp/core/domain";
import type {
  CostingConfirmOutcome,
  CostingInvalid,
  CostingPostingConfirm,
  CostingPostingPreviewResult,
  CostingLineRole,
  CostingPostingRequest,
} from "@erp/core/contracts/costing-posting";
import {
  costingPostingConfirmSchema,
  costingPostingRequestSchema,
} from "@erp/core/contracts/costing-posting-schema";
import {
  type CostingEvaluation,
  costingInputsInvalid,
  evaluateCostingPosting,
} from "./costing-posting-evaluate.ts";
import {
  costingCommandKey,
  costingIds,
  costingPreviewFingerprint,
  costingRunId,
  costingSourceRef,
} from "./costing-posting-keys.ts";
import {
  type CostingPlanContext,
  mismatchInvalid,
  planDraft,
  planMismatch,
  postingDraft,
  previewLines,
} from "./costing-posting-plan.ts";
import type { CostingPostingStoredRun } from "./costing-posting-repository.ts";
import { postedRunRow, previewOutcome } from "./costing-posting-rows.ts";
import { costingMemo, costingModule } from "./costing-posting-source.ts";
import type { JournalPreview } from "./journals.ts";

// GL-COST-01 §5: the posting preview and confirm. A confirm reads the committed run first, so a
// retried command answers with what it wrote even after the period closed or an account changed.

/** The service re-checks the wire shape; the routes reject a bad body before it gets here. */
export function checkedShape<T>(
  schema: { safeParse(value: unknown): { success: boolean } },
  value: T,
): T {
  if (!schema.safeParse(value).success) throw new DomainError("INVALID_INPUT");
  return value;
}

export interface PostingCommand {
  readonly request: CostingPostingRequest;
  readonly commandKey: string;
  readonly runId: string;
  readonly period: string;
}
function postingCommand(ctx: CostingPlanContext, company: string, request: CostingPostingRequest) {
  const commandKey = costingCommandKey(ctx.tools.hash, request);
  const runId = costingRunId(ctx.tools.hash, company, commandKey);
  return { request, commandKey, runId, period: request.accountingDate.slice(0, 7) };
}
const committedRun = (ctx: CostingPlanContext, company: string, command: PostingCommand) =>
  ctx.repo.costingPostingRunByKey(
    company,
    command.request.sourceType,
    command.request.sourceRef,
    command.period,
  );

interface PlannedPosting {
  readonly evaluation: CostingEvaluation;
  readonly preview: JournalPreview;
  readonly fingerprint: string;
}
/** Evaluate, then plan the one journal and hold it to the §2 lines (§2a). */
async function planPosting(
  ctx: CostingPlanContext,
  company: string,
  command: PostingCommand,
): Promise<PlannedPosting | CostingInvalid> {
  const evaluation = await evaluateCostingPosting(ctx.repo, company, command.request);
  if (evaluation.status === "invalid") return evaluation;
  const { request, commandKey, runId } = command;
  const { journalId } = costingIds(ctx.tools.hash, company, commandKey, "posting");
  const { sourceType } = request;
  const header = {
    id: journalId,
    sourceRef: costingSourceRef(sourceType, runId, "posting"),
    date: request.accountingDate,
    memo: costingMemo(sourceType, "posting", request.sourceRef),
  };
  // GL-COST-03 §2: every activity costing line names its own account.
  const accounts = request.sourceType === "activityCosting" ? {} : request.accounts;
  const draft = postingDraft(header, evaluation.lines, accounts);
  const preview = await planDraft(ctx, company, draft, costingModule(sourceType));
  const mismatch = planMismatch(preview, evaluation.lines, accounts);
  if (mismatch) return mismatchInvalid(mismatch);
  const fingerprint = costingPreviewFingerprint(ctx.tools.hash, commandKey, preview.fingerprint);
  return { evaluation, preview, fingerprint };
}

export async function previewPosting(
  ctx: CostingPlanContext,
  company: string,
  request: CostingPostingRequest,
): Promise<CostingPostingPreviewResult> {
  checkedShape(costingPostingRequestSchema, request);
  const inputsInvalid = costingInputsInvalid(request);
  if (inputsInvalid) return inputsInvalid;
  const command = postingCommand(ctx, company, request);
  const planned = await planPosting(ctx, company, command);
  if (!("preview" in planned)) return planned;
  const roles: readonly CostingLineRole[] = planned.evaluation.lines.map((line) => line.role);
  const lines = await previewLines(ctx.repo, company, planned.preview, roles);
  const run = await committedRun(ctx, company, command);
  const existing = run && { runId: run.runId, sameCommand: run.commandKey === command.commandKey };
  // GL-COST-04 §2: only a checkable preview reads the period's balances, once.
  const checked = !existing && request.sourceType !== "jobCosting";
  const balances = checked && (await ctx.repo.reportBalances(company, command.period, "adjusted"));
  return previewOutcome(request, planned.evaluation, {
    lines,
    fingerprint: planned.fingerprint,
    ...(existing ? { existing } : {}),
    ...(balances ? { balances } : {}),
  });
}

/** Run inside the write transaction: committed facts, then plan, collision check and writes. */
export async function confirmPosting(
  ctx: CostingPlanContext,
  company: string,
  confirm: CostingPostingConfirm,
): Promise<CostingConfirmOutcome> {
  checkedShape(costingPostingConfirmSchema, confirm);
  const { fingerprint, ...request } = confirm;
  // A valid request alone has a command key; past that, committed facts come before mutable state.
  const inputsInvalid = costingInputsInvalid(request);
  if (inputsInvalid) return inputsInvalid;
  const command = postingCommand(ctx, company, request);
  const run = await committedRun(ctx, company, command);
  if (run) return committedOutcome(run, command.commandKey);
  const planned = await planPosting(ctx, company, command);
  if (!("preview" in planned)) return planned;
  if (planned.fingerprint !== fingerprint) return { status: "conflict", reason: "stale" };
  const { journalId, receiptKey } = costingIds(
    ctx.tools.hash,
    company,
    command.commandKey,
    "posting",
  );
  if (
    await idTaken(ctx, company, {
      journalId,
      receiptKey,
      sourceRef: planned.preview.plan.sourceRef,
    })
  )
    return { status: "collision" };
  if (await ctx.repo.costingPostingRun(company, command.runId)) return { status: "collision" };
  await ctx.journals.commit(ctx.repo, planned.preview, receiptKey);
  await ctx.repo.insertCostingPosting(company, {
    run: postedRunRow(command, ctx.tools.now()),
    lines: snapshotRows(planned),
    journalId,
  });
  return { status: "posted", runId: command.runId, journalId, created: true };
}

function committedOutcome(run: CostingPostingStoredRun, commandKey: string): CostingConfirmOutcome {
  if (run.commandKey !== commandKey)
    return { status: "conflict", reason: "already_posted", runId: run.runId };
  const posting = run.journals.find((journal) => journal.role === "posting");
  if (!posting) throw new Error("costing run without its posting journal");
  return { status: "posted", runId: run.runId, journalId: posting.journalId, created: false };
}

/** §5: a derived id that is already taken is reported, never overwritten or retried. */
export async function idTaken(
  ctx: CostingPlanContext,
  company: string,
  ids: { readonly journalId: string; readonly receiptKey: string; readonly sourceRef: string },
): Promise<boolean> {
  return (
    (await ctx.repo.costingReceiptKeyTaken(ids.receiptKey)) ||
    (await ctx.repo.journalEntry(company, ids.journalId)) !== null ||
    (await ctx.repo.journalSourceExists(company, ids.sourceRef))
  );
}

function snapshotRows({ evaluation, preview }: PlannedPosting) {
  const planned = preview.plan.journals[0]?.lines ?? [];
  return planned.map((line, index) => ({
    lineNo: index + 1,
    role: evaluation.lines[index]?.role as CostingLineRole,
    account: line.account,
    debitMinor: line.debit,
    creditMinor: line.credit,
    dimensions: line.dimensions,
  }));
}
