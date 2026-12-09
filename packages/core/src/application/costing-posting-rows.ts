import type {
  ActivityPreviewLine,
  CostingLineRole,
  CostingPostingPreviewResult,
  CostingPostingRequest,
  CostingPreviewLine,
  ProcessPreviewLine,
} from "@erp/core/contracts/costing-posting";
import type { PostingCommand } from "./costing-posting-command.ts";
import type { CostingEvaluation } from "./costing-posting-evaluate.ts";
import {
  activityGlCheck,
  type GlBalanceRow,
  jobGlCheck,
  processGlCheck,
} from "./costing-posting-gl-check.ts";
import {
  normalizedActivityInputs,
  normalizedCostingInputs,
  normalizedProcessInputs,
} from "./costing-posting-keys.ts";
import type { CostingPostingRunRow } from "./costing-posting-repository.ts";

// GL-COST-02 §5–§6: what each source type answers and stores. The job costing shapes stay
// byte-for-byte those of GL-COST-01, except the optional preview `glCheck` (GL-COST-05, D1087);
// the process ones name their source type and method.
// GL-COST-03 §5: an activity line also names its activity, as the evaluated line does.

interface PreviewRest {
  readonly lines: readonly CostingPreviewLine<CostingLineRole>[];
  readonly fingerprint: string;
  readonly existing?: { readonly runId: string; readonly sameCommand: boolean };
  /** GL-COST-04: the period's balances, only when the preview is checked against the ledger. */
  readonly balances?: readonly GlBalanceRow[];
}

/** The ok preview; `lines` hold one role per evaluated line, so their roles match its source. */
export function previewOutcome(
  request: CostingPostingRequest,
  evaluation: CostingEvaluation,
  { lines, balances, ...rest }: PreviewRest,
): CostingPostingPreviewResult {
  if (evaluation.sourceType === "jobCosting") {
    if (request.sourceType !== "jobCosting") throw new Error("evaluation of another source");
    const jobLines = lines as readonly CostingPreviewLine[];
    const { figures } = evaluation;
    const glCheck =
      balances && jobGlCheck(balances, jobLines, request.accounts, figures.workInProcess);
    return { status: "ok", figures, lines: jobLines, ...rest, ...(glCheck ? { glCheck } : {}) };
  }
  if (evaluation.sourceType === "activityCosting") {
    const activityLines: ActivityPreviewLine[] = lines.map((line, index) => ({
      ...(line as ActivityPreviewLine),
      activity: evaluation.lines[index]?.activity ?? null,
    }));
    const { figures } = evaluation;
    const pools = request.sourceType === "activityCosting" ? request.accounts.pools : [];
    const glCheck = balances && activityGlCheck(balances, activityLines, pools);
    const activity = { status: "ok", sourceType: "activityCosting", figures } as const;
    return { ...activity, lines: activityLines, ...rest, ...(glCheck ? { glCheck } : {}) };
  }
  if (request.sourceType !== "processCosting") throw new Error("evaluation of another source");
  const { figures } = evaluation;
  const account = request.accounts.workInProcess;
  const glCheck = balances && processGlCheck(balances, lines, account, figures);
  return {
    status: "ok",
    sourceType: "processCosting",
    method: request.method,
    figures,
    lines: lines as readonly ProcessPreviewLine[],
    ...rest,
    ...(glCheck ? { glCheck } : {}),
  };
}

/** The run row a confirm writes: the normalized inputs the command key was taken over. */
export function postedRunRow(command: PostingCommand, recordedAt: string): CostingPostingRunRow {
  const { request, runId, period, commandKey } = command;
  const { sourceRef, accountingDate } = request;
  const base = { runId, sourceRef, period, accountingDate };
  if (request.sourceType === "jobCosting") {
    const inputs = normalizedCostingInputs(request.inputs);
    const { accounts } = request;
    return { ...base, sourceType: "jobCosting", inputs, accounts, commandKey, recordedAt };
  }
  if (request.sourceType === "activityCosting") {
    const inputs = normalizedActivityInputs(request.inputs);
    const { workInProcess, pools } = request.accounts;
    const accounts = { workInProcess, pools };
    const sourceType = "activityCosting";
    return { ...base, sourceType, inputs, accounts, commandKey, recordedAt };
  }
  const { method, accounts } = request;
  const inputs = normalizedProcessInputs(request.inputs);
  const sourceType = "processCosting";
  return { ...base, sourceType, method, inputs, accounts, commandKey, recordedAt };
}
