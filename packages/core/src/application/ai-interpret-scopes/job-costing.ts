import {
  jobCostingFigures,
  type JobCostingFigures,
  type JobCostingInputs,
} from "@erp/core/contracts/job-costing";
import { jobCostingInputSchema } from "@erp/core/contracts/job-costing-schema";
import type { AiInterpretRequest } from "./index.ts";

/**
 * FAMA-29 `jobCosting` (D1031): the only keys sent for this scope. The request's inputs as they
 * passed the strict schema and the result the server recomputes from them with the page's own
 * function; no company name or code, account balance, voucher, ledger or sample id. A result sent
 * by the page fails the schema.
 */
export interface JobCostingContext {
  readonly scope: "jobCosting";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly inputs: JobCostingInputs;
  readonly result: JobCostingFigures;
}

/** The well-formed inputs, or undefined; the route has already parsed them the same way (D911). */
function jobCostingInputsOf({ scope }: AiInterpretRequest): JobCostingInputs | undefined {
  if (scope.kind !== "jobCosting") return undefined;
  const parsed = jobCostingInputSchema.safeParse(scope.inputs);
  return parsed.success ? parsed.data : undefined;
}

/** Every field is well-formed; there is no whole-set rule, so the result is always figures. */
export function acceptsJobCosting(input: AiInterpretRequest): boolean {
  return jobCostingInputsOf(input) !== undefined;
}

/** Nothing is read: the context is the request's own numbers and their calculation. */
export async function readJobCostingContext(
  _repo: unknown,
  input: AiInterpretRequest,
): Promise<JobCostingContext> {
  const inputs = jobCostingInputsOf(input);
  if (!inputs) throw new TypeError("jobCosting scope expected");
  return {
    scope: "jobCosting",
    teaching: input.teaching,
    language: input.language,
    inputs,
    result: jobCostingFigures(inputs),
  };
}

/**
 * What the model is told about this scope; ai-interpret.ts adds the shared rules. It states only
 * what the calculation shows (D1031): no pricing or production advice beyond these figures.
 */
export const jobCostingInstructions = [
  "Interpret the job order costing in `context.result` for a management accountant, in plain",
  "text only (one plant-wide predetermined rate on direct labour hours). Quote the",
  "`predeterminedRate`, the total `appliedOverhead`, the `overheadDifference` with its",
  "`differenceEffect` (under: actual overhead above applied; over: below; zero: equal) and the",
  "`adjustedCostOfGoodsSold`. Say that `workInProcess` stays on the balance sheet only when a job",
  "is `inProcess`, and `finishedGoods` only when a job is `finished`; when every job is `sold` say",
  "nothing stays on the balance sheet. Only `costOfGoodsSold` is this period's expense. When",
  "`differenceEffect` is under or over, the whole difference closes to cost of goods sold; when it",
  "is zero, say there is no difference to close. Each job's applied overhead is its",
  "hours times the exact rate, rounded to the cent job by job, never the shown four-place rate",
  "times the hours, so never multiply shown values. Draw no conclusion the figures do not show.",
  "Amounts are decimal strings.",
].join(" ");

/** FAMA-29 (D1031): the registry entry; 1–5 jobs held by the schema; nothing refused. */
export const jobCostingScope = {
  accepts: acceptsJobCosting,
  read: readJobCostingContext,
  rows: () => 1,
  maxRows: 1,
};
