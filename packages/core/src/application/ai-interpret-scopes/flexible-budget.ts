import {
  calculateFlexibleBudget,
  flexibleBudgetInputSchema,
  type FlexibleBudgetInputs,
  type FlexibleBudgetResult,
} from "../management-accounting/flexible-budget.ts";
import type { AiInterpretRequest } from "./index.ts";

/**
 * FAMA-12 `flexibleBudget` (D903): the only keys sent for this scope. The fourteen inputs as
 * decimal strings and both tables the server recomputes from them with the page's own function;
 * no company, account, journal or party. A result sent by the page is never accepted.
 */
export interface FlexibleBudgetContext {
  readonly scope: "flexibleBudget";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly inputs: FlexibleBudgetInputs;
  readonly result: FlexibleBudgetResult;
}

/**
 * The fourteen valid inputs, or undefined for any other shape or value. The route has already
 * parsed them with the same strict schema (D911); callers of the service are held to it too.
 */
function flexibleBudgetInputsOf({ scope }: AiInterpretRequest): FlexibleBudgetInputs | undefined {
  if (scope.kind !== "flexibleBudget") return undefined;
  const parsed = flexibleBudgetInputSchema.safeParse(scope.inputs);
  return parsed.success ? parsed.data : undefined;
}

/** The scope's inputs are exactly the fourteen fields, each within its rule. */
export function acceptsFlexibleBudget(input: AiInterpretRequest): boolean {
  return flexibleBudgetInputsOf(input) !== undefined;
}

/** Nothing is read: the context is the request's own numbers and their calculation. */
export async function readFlexibleBudgetContext(
  _repo: unknown,
  input: AiInterpretRequest,
): Promise<FlexibleBudgetContext> {
  const inputs = flexibleBudgetInputsOf(input);
  if (!inputs) throw new TypeError("flexibleBudget scope expected");
  return {
    scope: "flexibleBudget",
    teaching: input.teaching,
    language: input.language,
    inputs,
    result: calculateFlexibleBudget(inputs),
  };
}
