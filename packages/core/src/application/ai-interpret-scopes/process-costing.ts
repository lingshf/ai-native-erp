import {
  calculateProcessCosting,
  processCostingInputSchema,
  type ProcessCostingInputs,
  type ProcessCostingResult,
} from "@erp/core/contracts/process-costing";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-17 `processCosting` (D937 ⑨): the only keys sent for this scope. The request's nine inputs
 * as they passed the strict schema and the result the server recomputes from them with the page's
 * own function; no company, account, journal or party. A result sent by the page fails the schema.
 */
export interface ProcessCostingContext {
  readonly scope: "processCosting";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly inputs: ProcessCostingInputs;
  readonly result: ProcessCostingResult;
}

/** The well-formed inputs, or undefined; the route has already parsed them the same way (D911). */
function processCostingInputsOf({ scope }: AiInterpretRequest): ProcessCostingInputs | undefined {
  if (scope.kind !== "processCosting") return undefined;
  const parsed = processCostingInputSchema.safeParse(scope.inputs);
  return parsed.success ? parsed.data : undefined;
}

/** Every field is well-formed; the whole-set rules are the calculation's. */
export function acceptsProcessCosting(input: AiInterpretRequest): boolean {
  return processCostingInputsOf(input) !== undefined;
}

/** Nothing is read: the context is the request's own numbers and their calculation. */
export async function readProcessCostingContext(
  _repo: unknown,
  input: AiInterpretRequest,
): Promise<ProcessCostingContext> {
  const inputs = processCostingInputsOf(input);
  if (!inputs) throw new TypeError("processCosting scope expected");
  return {
    scope: "processCosting",
    teaching: input.teaching,
    language: input.language,
    inputs,
    result: calculateProcessCosting(inputs),
  };
}

/**
 * The whole-set problems the model must not be asked about (D937 ⑤, ⑧); undefined when there is a
 * result to explain. A FIFO block that does not apply is a result, not a problem.
 */
export function processCostingRefusal(context: AiInterpretContext) {
  if (context.scope !== "processCosting" || context.result.status !== "invalid") return undefined;
  return context.result.issues.map(({ field, cost, code }) => ({
    path: [field ?? cost ?? ""],
    code,
  }));
}

/** FAMA-17 (D937): the registry entry; nine fixed fields, no rows, whole-set problems refused. */
export const processCostingScope = {
  accepts: acceptsProcessCosting,
  read: readProcessCostingContext,
  rows: () => 1,
  maxRows: 1,
  refusal: processCostingRefusal,
};
