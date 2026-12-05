import {
  activityCostingInputSchema,
  calculateActivityCosting,
  type ActivityCostingInputs,
  type ActivityCostingResult,
} from "../management-accounting/activity-costing.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-15 `activityCosting` (D923): the only keys sent for this scope. Both tables' inputs as
 * decimal strings and the result the server recomputes from them with the page's own function; no
 * company, account, journal or party. A result sent by the page is never accepted.
 */
export interface ActivityCostingContext {
  readonly scope: "activityCosting";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly inputs: ActivityCostingInputs;
  readonly result: ActivityCostingResult;
}

/** The well-formed inputs, or undefined; the route has already parsed them the same way (D911). */
function activityCostingInputsOf({ scope }: AiInterpretRequest): ActivityCostingInputs | undefined {
  if (scope.kind !== "activityCosting") return undefined;
  const parsed = activityCostingInputSchema.safeParse(scope.inputs);
  return parsed.success ? parsed.data : undefined;
}

/** Every field is well-formed; row counts, names and driver totals are the calculation's. */
export function acceptsActivityCosting(input: AiInterpretRequest): boolean {
  return activityCostingInputsOf(input) !== undefined;
}

/** Nothing is read: the context is the request's own numbers and their calculation. */
export async function readActivityCostingContext(
  _repo: unknown,
  input: AiInterpretRequest,
): Promise<ActivityCostingContext> {
  const inputs = activityCostingInputsOf(input);
  if (!inputs) throw new TypeError("activityCosting scope expected");
  return {
    scope: "activityCosting",
    teaching: input.teaching,
    language: input.language,
    inputs,
    result: calculateActivityCosting(inputs),
  };
}

/** The larger table's rows, counted against the 10-row limit (D923: refused, never cut). */
export function activityCostingRows(context: AiInterpretContext): number {
  if (context.scope !== "activityCosting") return 0;
  return Math.max(context.inputs.products.length, context.inputs.activities.length);
}

/**
 * The whole-table problems the model must not be asked about (duplicate names, a zero driver
 * total, driver quantities not matching the products), one per table and code so the answer stays
 * within ten issues (D933 ③); undefined when there is a result to explain.
 */
export function activityCostingRefusal(context: AiInterpretContext) {
  if (context.scope !== "activityCosting" || context.result.status !== "invalid") return undefined;
  const firsts = new Map<string, { path: string[]; code: string }>();
  for (const { table, row, code } of context.result.issues) {
    const path = row === undefined ? [table] : [table, String(row)];
    if (!firsts.has(`${table}:${code}`)) firsts.set(`${table}:${code}`, { path, code });
  }
  return [...firsts.values()];
}
