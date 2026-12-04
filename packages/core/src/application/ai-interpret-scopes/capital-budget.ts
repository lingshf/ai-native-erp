import {
  calculateCapitalBudget,
  capitalBudgetInputSchema,
  type CapitalBudgetInputs,
  type CapitalBudgetResult,
} from "../management-accounting/capital-budgeting.ts";
import type { AiInterpretRequest } from "./index.ts";

/**
 * FAMA-13 `capitalBudget` (D904): the only keys sent for this scope. The investment, rate and
 * yearly cash flows as decimal strings, and the five measures with the yearly table the server
 * recomputes from them with the page's own function; no company, account, journal or party.
 * A result sent by the page is never accepted.
 */
export interface CapitalBudgetContext {
  readonly scope: "capitalBudget";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly inputs: CapitalBudgetInputs;
  readonly result: CapitalBudgetResult;
}

/** The valid inputs, or undefined for any other shape or value (the route parses the same). */
function capitalBudgetInputsOf({ scope }: AiInterpretRequest): CapitalBudgetInputs | undefined {
  if (scope.kind !== "capitalBudget") return undefined;
  const parsed = capitalBudgetInputSchema.safeParse(scope.inputs);
  return parsed.success ? parsed.data : undefined;
}

/** Each field is within its rule; the number of years is the registry's `maxRows`. */
export function acceptsCapitalBudget(input: AiInterpretRequest): boolean {
  return capitalBudgetInputsOf(input) !== undefined;
}

/** Nothing is read: the context is the request's own numbers and their calculation. */
export async function readCapitalBudgetContext(
  _repo: unknown,
  input: AiInterpretRequest,
): Promise<CapitalBudgetContext> {
  const inputs = capitalBudgetInputsOf(input);
  if (!inputs) throw new TypeError("capitalBudget scope expected");
  return {
    scope: "capitalBudget",
    teaching: input.teaching,
    language: input.language,
    inputs,
    result: calculateCapitalBudget(inputs),
  };
}
