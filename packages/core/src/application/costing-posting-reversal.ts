import { DomainError } from "@erp/core/domain";
import type {
  ActivityPreviewLine,
  CostingConfirmOutcome,
  CostingPreviewLine,
  CostingReversalConfirm,
  CostingReversalPreview,
  CostingReversalRequest,
  ProcessPreviewLine,
} from "@erp/core/contracts/costing-posting";
import {
  costingReversalConfirmSchema,
  costingReversalRequestSchema,
  costingRunIdSchema,
} from "@erp/core/contracts/costing-posting-schema";
import { activityOfLines } from "./costing-posting-activity.ts";
import { checkedShape, idTaken } from "./costing-posting-command.ts";
import { requiredCostingCompany } from "./costing-posting-evaluate.ts";
import {
  costingIds,
  costingPreviewFingerprint,
  costingReversalKey,
  costingSourceRef,
} from "./costing-posting-keys.ts";
import {
  type CostingPlanContext,
  planDraft,
  previewLines,
  reversalDraft,
} from "./costing-posting-plan.ts";
import type { CostingPostingStoredRun } from "./costing-posting-repository.ts";
import { costingMemo, costingModule } from "./costing-posting-source.ts";

// GL-COST-01 §5: a red-letter reversal is the run module's correction chain `reverse` of the posting
// journal: debits and credits swapped, never negative lines. The run and its posting stay as written.
// GL-COST-02 §4: the module and memo come from the stored run's source type.

interface ReversalCommand {
  readonly run: CostingPostingStoredRun;
  readonly postingJournalId: string;
  readonly reversalKey: string;
  /** The reversal already written, and whether this same command wrote it. */
  readonly existing: { readonly journalId: string; readonly sameCommand: boolean } | null;
}
async function reversalCommand(
  ctx: CostingPlanContext,
  company: string,
  runId: string,
  request: CostingReversalRequest,
): Promise<ReversalCommand> {
  checkedShape(costingRunIdSchema, runId);
  await requiredCostingCompany(ctx.repo, company);
  const run = await ctx.repo.costingPostingRun(company, runId);
  if (!run) throw new DomainError("NOT_FOUND");
  const journalOf = (role: string) => run.journals.find((journal) => journal.role === role) ?? null;
  const posting = journalOf("posting");
  if (!posting) throw new Error("costing run without its posting journal");
  const reversalKey = costingReversalKey(ctx.tools.hash, runId, request.accountingDate);
  const reversal = journalOf("reversal");
  return {
    run,
    postingJournalId: posting.journalId,
    reversalKey,
    existing: reversal && {
      journalId: reversal.journalId,
      sameCommand: reversal.commandKey === reversalKey,
    },
  };
}

async function planReversal(
  ctx: CostingPlanContext,
  company: string,
  command: ReversalCommand,
  request: CostingReversalRequest,
) {
  const { run, reversalKey } = command;
  const ids = costingIds(ctx.tools.hash, company, reversalKey, "reversal");
  const header = {
    id: ids.journalId,
    sourceRef: costingSourceRef(run.sourceType, run.runId, "reversal"),
    date: request.accountingDate,
    memo: costingMemo(run.sourceType, "reversal", run.sourceRef),
  };
  const draft = reversalDraft(header, command.postingJournalId);
  const preview = await planDraft(ctx, company, draft, costingModule(run.sourceType));
  const fingerprint = costingPreviewFingerprint(ctx.tools.hash, reversalKey, preview.fingerprint);
  return { ids, preview, fingerprint };
}

export async function previewReversal(
  ctx: CostingPlanContext,
  company: string,
  runId: string,
  request: CostingReversalRequest,
): Promise<CostingReversalPreview> {
  checkedShape(costingReversalRequestSchema, request);
  const command = await reversalCommand(ctx, company, runId, request);
  if (command.existing) return { status: "reversed", existing: command.existing };
  const { preview, fingerprint } = await planReversal(ctx, company, command, request);
  const snapshot = await ctx.repo.costingPostingLines(company, runId);
  const roles = snapshot.map((line) => line.role);
  const lines = await previewLines(ctx.repo, company, preview, roles);
  const { run } = command;
  if (run.sourceType === "jobCosting")
    return { status: "ok", lines: lines as CostingPreviewLine[], fingerprint };
  if (run.sourceType === "activityCosting") {
    const activities = activityOfLines(run.inputs);
    const activityLines = lines.map(
      (line, index): ActivityPreviewLine => ({
        ...(line as ActivityPreviewLine),
        activity: activities[index] ?? null,
      }),
    );
    return { status: "ok", sourceType: "activityCosting", lines: activityLines, fingerprint };
  }
  const sourceType = "processCosting";
  return { status: "ok", sourceType, lines: lines as ProcessPreviewLine[], fingerprint };
}

/** Run inside the write transaction: committed reversal first, then plan, check and write. */
export async function confirmReversal(
  ctx: CostingPlanContext,
  company: string,
  runId: string,
  confirm: CostingReversalConfirm,
): Promise<CostingConfirmOutcome> {
  checkedShape(costingReversalConfirmSchema, confirm);
  const { fingerprint, ...request } = confirm;
  const command = await reversalCommand(ctx, company, runId, request);
  const { existing } = command;
  if (existing && !existing.sameCommand)
    return { status: "conflict", reason: "already_reversed", runId };
  if (existing) return { status: "posted", runId, journalId: existing.journalId, created: false };
  const planned = await planReversal(ctx, company, command, request);
  if (planned.fingerprint !== fingerprint) return { status: "conflict", reason: "stale" };
  const { journalId, receiptKey } = planned.ids;
  if (
    await idTaken(ctx, company, {
      journalId,
      receiptKey,
      sourceRef: planned.preview.plan.sourceRef,
    })
  )
    return { status: "collision" };
  await ctx.journals.commit(ctx.repo, planned.preview, receiptKey);
  await ctx.repo.insertCostingReversal(company, runId, journalId, command.reversalKey);
  return { status: "posted", runId, journalId, created: true };
}
