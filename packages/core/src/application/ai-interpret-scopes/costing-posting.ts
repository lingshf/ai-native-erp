import type {
  CostingPostingIssue,
  CostingPostingRequest,
} from "@erp/core/contracts/costing-posting";
import { costingPostingRequestSchema } from "@erp/core/contracts/costing-posting-schema";
import type { JobCostingFigures } from "@erp/core/contracts/job-costing";
import { formatMinor } from "@erp/core/domain";
import { evaluateCostingPosting } from "../costing-posting-evaluate.ts";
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
export interface CostingPostingContext {
  readonly scope: "costingPosting";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly currency: string;
  readonly sourceType: CostingPostingRequest["sourceType"];
  readonly period: string;
  readonly jobCount: number;
  readonly amounts: CostingPostingAmounts;
  readonly lines: readonly {
    readonly side: "debit" | "credit";
    readonly amount: string;
    readonly category: string;
  }[];
}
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

/** Recomputes the preview's evaluation (§2–§3) for the request's own company; reads, never writes. */
export async function readCostingPostingContext(
  repo: MasterDataRepository,
  input: AiInterpretRequest,
): Promise<CostingPostingContext | CostingPostingRefusedContext> {
  const request = costingRequestOf(input);
  if (!request) throw new TypeError("costingPosting scope expected");
  const evaluation = await evaluateCostingPosting(repo, input.company, request);
  if (evaluation.status === "invalid")
    return {
      scope: "costingPosting",
      teaching: input.teaching,
      language: input.language,
      refused: evaluation.issues,
    };
  const { company, figures, lines, accounts } = evaluation;
  const money = (minor: bigint) => formatMinor(Number(minor), company.scale);
  return {
    scope: "costingPosting",
    teaching: input.teaching,
    language: input.language,
    currency: company.currency,
    sourceType: request.sourceType,
    period: request.accountingDate.slice(0, 7),
    jobCount: request.inputs.jobs.length,
    amounts: {
      directMaterials: figures.totals.directMaterials,
      directLabour: figures.totals.directLabour,
      appliedOverhead: figures.totals.appliedOverhead,
      actualOverhead: figures.actualOverhead,
      overheadDifference: figures.overheadDifference,
      differenceEffect: figures.differenceEffect,
      workInProcess: figures.workInProcess,
      finishedGoods: figures.finishedGoods,
      costOfGoodsSold: figures.costOfGoodsSold,
      adjustedCostOfGoodsSold: figures.adjustedCostOfGoodsSold,
    },
    lines: lines.map((line) => ({
      side: line.debit > 0n ? "debit" : "credit",
      amount: money(line.debit > 0n ? line.debit : line.credit),
      category: accounts.get(request.accounts[line.role])?.category ?? "",
    })),
  };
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
  "journal that moves this period's job order costs through the ledger. Walk through `lines` in",
  "order by side and account `category`: work in process, finished goods and cost of goods sold",
  "are debited (cost of goods sold is credited when over-applied overhead exceeds it), and raw",
  "materials, labour and overhead are credited with what the jobs used and the overhead actually",
  "incurred. Quote `amounts.overheadDifference` with `amounts.differenceEffect` (under: actual",
  "above applied; over: below; zero: equal) and say the difference closes to cost of goods sold,",
  "giving `amounts.adjustedCostOfGoodsSold`. The debits equal the credits. Never multiply or",
  "subtract shown values and draw no conclusion the figures do not show. Amounts are decimal strings.",
].join(" ");

/** GL-COST-01 (D1051): the registry entry; one row; an invalid preview is refused. */
export const costingPostingScope = {
  accepts: acceptsCostingPosting,
  read: readCostingPostingContext,
  rows: () => 1,
  maxRows: 1,
  refusal: costingPostingRefusal,
};
