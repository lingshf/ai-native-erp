import {
  calculateCapitalBudget,
  type CapitalBudgetClaims,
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

const atRate = "At `context.inputs.discountRate` percent the net present value is";
/** With an internal rate of return, the NPV's sign says how the project's return compares. */
const comparedWithReturn: Record<CapitalBudgetClaims["npvAtRate"], string> = {
  positive: `${atRate} positive: say the project earns more than that rate.`,
  zero: `${atRate} exactly zero: say the project earns exactly that rate, adding and losing no value; do not say it earns more or less.`,
  negative: `${atRate} negative: say the project earns less than that rate.`,
};
/** Without one, only whether value is added at the rate; `irr.reason` is the fixed text's. */
const valueAtRate: Record<CapitalBudgetClaims["npvAtRate"], string> = {
  positive: "positive: say the project adds value",
  zero: "exactly zero: say the project neither adds nor loses value",
  negative: "negative: say the project loses value",
};
const roundedNote =
  "The shown `npv` is rounded to the cent; the sign above is from the unrounded value.";

/**
 * AUDIT-12 (D1161) MA6-1: the claims hook's sentence for the exact NPV sign at the discount
 * rate, in place of the fixed instruction's "earns more than" request.
 */
export function capitalBudgetClaimsInstruction(
  npvClaims: CapitalBudgetClaims,
  irrApplicable: boolean,
): string {
  const sign = irrApplicable
    ? comparedWithReturn[npvClaims.npvAtRate]
    : `${atRate} ${valueAtRate[npvClaims.npvAtRate]} at that rate, and compare it with no rate of return.`;
  return npvClaims.shownNpvRounded ? `${sign} ${roundedNote}` : sign;
}
