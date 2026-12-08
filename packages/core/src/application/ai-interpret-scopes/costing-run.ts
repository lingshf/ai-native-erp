import type { CostingPostingRunDetail } from "@erp/core/contracts/costing-posting";
import { costingRunIdSchema } from "@erp/core/contracts/costing-posting-schema";
import { DomainError } from "@erp/core/domain";
import type { CostingPostingScope } from "../costing-posting-repository.ts";
import { costingRunDetail } from "../costing-posting-runs.ts";
import { required } from "../trade-item-detail.ts";
import {
  type CostingSourceFigures,
  costingContextBody,
  costingContextLines,
} from "./costing-context-parts.ts";
import type {
  ActivityCostingPostingContext,
  JobCostingPostingContext,
  ProcessCostingPostingContext,
} from "./costing-posting.ts";
import { costingPostingInstructions } from "./costing-posting.ts";
import type { AiInterpretRequest } from "./index.ts";

/**
 * AI-22 `costingRun` (D1067 ②): one recorded costing run, read by id. The keys of the same source
 * type's `costingPosting` context with `scope` renamed and `reversed` added; the lines are the
 * posting journal's. Never a run, journal or batch number, accounting date or account code.
 */
type RunContext<Context> = Omit<Context, "scope"> & {
  readonly scope: "costingRun";
  readonly reversed: boolean;
};
export type CostingRunContext =
  | RunContext<JobCostingPostingContext>
  | RunContext<ProcessCostingPostingContext>
  | RunContext<ActivityCostingPostingContext>;

export function acceptsCostingRun({ scope }: AiInterpretRequest): boolean {
  return scope.kind === "costingRun" && costingRunIdSchema.safeParse(scope.runId).success;
}

function recordedSource(run: CostingPostingRunDetail): CostingSourceFigures {
  if (run.sourceType === "jobCosting")
    return { sourceType: run.sourceType, jobCount: run.inputs.jobs.length, figures: run.figures };
  if (run.sourceType === "processCosting")
    return { sourceType: run.sourceType, method: run.method, figures: run.figures };
  return { sourceType: run.sourceType, figures: run.figures };
}

/**
 * The run as recorded (D1067 ①): never re-evaluated, so a closed period or an account deactivated
 * since posting still reads. An unknown run is NOT_FOUND; a month other than its period is invalid.
 */
export async function readCostingRunContext(
  repo: CostingPostingScope,
  input: AiInterpretRequest,
): Promise<CostingRunContext> {
  if (input.scope.kind !== "costingRun") throw new TypeError("costingRun scope expected");
  const run = await costingRunDetail(repo, input.company, input.scope.runId);
  if (run.period !== input.month) throw new DomainError("INVALID_INPUT");
  const { currency } = required(await repo.company(input.company));
  const codes = [...new Set(run.lines.map((line) => line.account))];
  const found = await repo.accountsByCodes(input.company, codes);
  const lines = costingContextLines(
    run.lines,
    new Map(found.map((account) => [account.code, account])),
  );
  const { teaching, language } = input;
  return {
    scope: "costingRun",
    teaching,
    language,
    currency,
    ...costingContextBody(recordedSource(run), run.period, lines),
    reversed: run.reversalJournalId !== null,
  };
}

/** D1067 ③: the preview's instruction, then what a recorded and a reversed run add. */
export const costingRunInstructions = [
  costingPostingInstructions,
  "This journal is already recorded; its amounts are as posted, not a plan.",
  "When `reversed` is true, the posting was offset by a reversal journal with debits and credits",
  "swapped, so the costs are back in the accounts they were in before the posting; say so first",
  "and never suggest reversing it again.",
].join(" ");

/** AI-22 (D1067): the registry entry; one run, never refused once read. */
export const costingRunScope = {
  accepts: acceptsCostingRun,
  read: readCostingRunContext,
  rows: () => 1,
  maxRows: 1,
};
