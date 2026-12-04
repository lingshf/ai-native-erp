import {
  calculateFlexibleBudget,
  flexibleBudgetInputKeys,
  flexibleBudgetIssues,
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

/** The fourteen valid inputs in form order, or undefined for any other shape or value. */
function flexibleBudgetInputsOf({ scope }: AiInterpretRequest): FlexibleBudgetInputs | undefined {
  if (scope.kind !== "flexibleBudget") return undefined;
  const { inputs } = scope;
  const keys = Object.keys(inputs);
  const exact =
    keys.length === flexibleBudgetInputKeys.length &&
    flexibleBudgetInputKeys.every((key) => Object.hasOwn(inputs, key));
  if (!exact || flexibleBudgetIssues(inputs).length > 0) return undefined;
  return Object.fromEntries(
    flexibleBudgetInputKeys.map((key) => [key, inputs[key]]),
  ) as FlexibleBudgetInputs;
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
