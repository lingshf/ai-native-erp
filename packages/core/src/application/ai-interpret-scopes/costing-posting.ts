import type {
  CostingPostingIssue,
  CostingPostingRequest,
  ProcessCostingMethod,
  ProcessPostingFigures,
} from "@erp/core/contracts/costing-posting";
import { costingPostingRequestSchema } from "@erp/core/contracts/costing-posting-schema";
import type { JobCostingFigures } from "@erp/core/contracts/job-costing";
import { formatMinor } from "@erp/core/domain";
import { type CostingEvaluation, evaluateCostingPosting } from "../costing-posting-evaluate.ts";
import {
  type CostingSourceFigures,
  costingContextBody,
  costingContextLines,
} from "./costing-context-parts.ts";
import type { CostingRoleAccounts } from "../costing-posting-source.ts";
import type { MasterDataRepository } from "../master-data.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/** GL-COST-01 §7 (D1051): the ten amounts sent, MA-15's figures as decimal strings. */
export interface CostingPostingAmounts {
  readonly directMaterials: string;
  readonly directLabour: string;
  readonly appliedOverhead: string;
  readonly actualOverhead: string;
  readonly overheadDifference: string;
  readonly differenceEffect: JobCostingFigures["differenceEffect"];
  readonly workInProcess: string;
  readonly finishedGoods: string;
  readonly costOfGoodsSold: string;
  readonly adjustedCostOfGoodsSold: string;
}
/**
 * GL-COST-01 `costingPosting` (D1051): the only keys sent for this scope — the shared fields, the
 * source type, the period and the job count, the amounts, and each line's side, amount and account
 * category in §2's order. Never an account code or name, report group, dimension, company, batch
 * number, run or journal id, job detail or accounting date.
 */
export interface CostingPostingContextLine {
  readonly side: "debit" | "credit";
  readonly amount: string;
  readonly category: string;
}
export interface JobCostingPostingContext {
  readonly scope: "costingPosting";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly currency: string;
  readonly sourceType: "jobCosting";
  readonly period: string;
  readonly jobCount: number;
  readonly amounts: CostingPostingAmounts;
  readonly lines: readonly CostingPostingContextLine[];
}
/**
 * GL-COST-02 §7 (D1057 ⑥): the process costing context — the job count gives way to the method,
 * non-monetary metadata, and the amounts are the eight summary figures. Never units, completion
 * percentages, equivalent units, unit costs or the other method's figures.
 */
export interface ProcessCostingPostingContext {
  readonly scope: "costingPosting";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly currency: string;
  readonly sourceType: "processCosting";
  readonly period: string;
  readonly method: ProcessCostingMethod;
  readonly amounts: ProcessPostingFigures;
  readonly lines: readonly CostingPostingContextLine[];
}
/**
 * GL-COST-03 §7 (D1060): the activity costing context — no new metadata key; the amounts are the
 * total, the products' shown allocations summed and the rounding between them. Never product,
 * activity or driver names, quantities, rates, per-product allocations or accounts.
 */
export interface ActivityCostingPostingContext {
  readonly scope: "costingPosting";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly currency: string;
  readonly sourceType: "activityCosting";
  readonly period: string;
  readonly amounts: {
    readonly totalCost: string;
    readonly allocatedShown: string;
    readonly roundingAdjustment: string;
  };
  readonly lines: readonly CostingPostingContextLine[];
}
export type CostingPostingContext =
  | JobCostingPostingContext
  | ProcessCostingPostingContext
  | ActivityCostingPostingContext;
/** The preview's `invalid`, kept on the server: it is refused before anything is sent. */
export interface CostingPostingRefusedContext {
  readonly scope: "costingPosting";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly refused: readonly CostingPostingIssue[];
}

/** The well-formed preview request, or undefined; the route has already parsed it the same way. */
function costingRequestOf({ scope }: AiInterpretRequest): CostingPostingRequest | undefined {
  if (scope.kind !== "costingPosting") return undefined;
  const parsed = costingPostingRequestSchema.safeParse(scope.inputs);
  return parsed.success ? parsed.data : undefined;
}

export function acceptsCostingPosting(input: AiInterpretRequest): boolean {
  return costingRequestOf(input) !== undefined;
}

/** The evaluated figures with the request's job count or method, for the shared context body. */
function evaluatedSource(
  evaluation: CostingEvaluation,
  request: CostingPostingRequest,
): CostingSourceFigures {
  const { sourceType } = evaluation;
  if (sourceType === "activityCosting") return { sourceType, figures: evaluation.figures };
  if (sourceType === "processCosting" && request.sourceType === "processCosting")
    return { sourceType, method: request.method, figures: evaluation.figures };
  if (sourceType === "jobCosting" && request.sourceType === "jobCosting")
    return { sourceType, jobCount: request.inputs.jobs.length, figures: evaluation.figures };
  throw new Error("evaluation of another source");
}

/** The planned lines by account code, as decimal strings in the company's scale. */
function evaluatedLines(evaluation: CostingEvaluation, request: CostingPostingRequest) {
  const roles: CostingRoleAccounts =
    request.sourceType === "activityCosting" ? {} : request.accounts;
  const money = (minor: bigint) => formatMinor(Number(minor), evaluation.company.scale);
  return evaluation.lines.map((line) => ({
    account: line.account ?? roles[line.role] ?? "",
    debit: money(line.debit),
    credit: money(line.credit),
  }));
}

/** Recomputes the preview's evaluation (§2–§3) for the request's own company; reads, never writes. */
export async function readCostingPostingContext(
  repo: MasterDataRepository,
  input: AiInterpretRequest,
): Promise<CostingPostingContext | CostingPostingRefusedContext> {
  const request = costingRequestOf(input);
  if (!request) throw new TypeError("costingPosting scope expected");
  const { teaching, language } = input;
  const evaluation = await evaluateCostingPosting(repo, input.company, request);
  if (evaluation.status === "invalid")
    return { scope: "costingPosting", teaching, language, refused: evaluation.issues };
  const { currency } = evaluation.company;
  const shared = { scope: "costingPosting" as const, teaching, language, currency };
  const lines = costingContextLines(evaluatedLines(evaluation, request), evaluation.accounts);
  const period = request.accountingDate.slice(0, 7);
  return { ...shared, ...costingContextBody(evaluatedSource(evaluation, request), period, lines) };
}
/** The preview's issues, which the model must not be asked about; undefined otherwise. */
export function costingPostingRefusal(context: AiInterpretContext) {
  if (context.scope !== "costingPosting" || !("refused" in context)) return undefined;
  return context.refused.map(({ path, code }) => ({ path: path.split("."), code }));
}

/**
 * What the model is told about this scope; ai-interpret.ts adds the shared rules. It states only
 * what the planned journal shows (D1051): no costing method advice, no account choice.
 */
export const costingPostingInstructions = [
  "Interpret the planned cost posting in `context` for an accountant, in plain text only: one",
  "journal that moves this period's costs through the ledger. When `sourceType` is jobCosting it",
  "moves job order costs. Walk through `lines` in",
  "order by side and account `category`: work in process, finished goods and cost of goods sold",
  "are debited (cost of goods sold is credited when over-applied overhead exceeds it), and raw",
  "materials, labour and overhead are credited with what the jobs used and the overhead actually",
  "incurred. Quote `amounts.overheadDifference` with `amounts.differenceEffect` (under: actual",
  "above applied; over: below; zero: equal) and say the difference closes to cost of goods sold,",
  "giving `amounts.adjustedCostOfGoodsSold`. The debits equal the credits. Never multiply or",
  "subtract shown values and draw no conclusion the figures do not show. Amounts are decimal strings.",
  "When `sourceType` is processCosting it moves process costs under `method` (weightedAverage or",
  "fifo): finished goods are debited with `amounts.completed`, raw materials and conversion cost",
  "are credited with this period's costs, and work in process is debited or credited with its",
  "change, or has no line when it did not change. To keep debits equal to credits, work in process",
  "is carried at `amounts.postedEndingWip` (total cost less completed cost); when",
  "`amounts.roundingAdjustment` is not 0.00, quote it as the rounding difference from the",
  "calculator's `amounts.endingWip`, without assuming a work in process line exists.",
  "When `sourceType` is activityCosting it moves activity-based overhead: work in process is",
  "debited with `amounts.totalCost` and each activity's cost pool is credited with its cost, so",
  "the journal balances; when `amounts.roundingAdjustment` is not 0.00, quote it as the difference",
  "between the total and the products' shown allocations summed (`amounts.allocatedShown`), which",
  "the journal does not post.",
].join(" ");

/** GL-COST-01 (D1051): the registry entry; one row; an invalid preview is refused. */
export const costingPostingScope = {
  accepts: acceptsCostingPosting,
  read: readCostingPostingContext,
  rows: () => 1,
  maxRows: 1,
  refusal: costingPostingRefusal,
};
