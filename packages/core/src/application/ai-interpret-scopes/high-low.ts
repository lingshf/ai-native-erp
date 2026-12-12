import {
  calculateHighLow,
  type HighLowContextResult,
  type HighLowInput,
  highLowClaimText,
  highLowContextResult,
  highLowInputSchema,
} from "../high-low.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-51 `highLow` (D1166 ④): the only keys sent for this scope. The request's input as it
 * passed the strict schema and the whitelisted result the server recomputes from it with the
 * page's own function, its `claims` included. The unrounded b, a and y0 never travel.
 */
export interface HighLowContext {
  readonly scope: "highLow";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: HighLowInput;
  readonly result: HighLowContextResult;
}

/** The input when it passes the strict schema (field rules and `tie` included), or undefined. */
function highLowInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "highLow") return undefined;
  const parsed = highLowInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly `rows` (2–12) and `forecast`, every field valid and no tie; only validates. */
export function acceptsHighLow(request: AiInterpretRequest): boolean {
  return highLowInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1166). */
export async function readHighLowContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<HighLowContext> {
  const input = highLowInputOf(request);
  const calculated = input ? calculateHighLow(input) : undefined;
  if (!input || calculated?.status !== "calculated") throw new TypeError("highLow scope expected");
  return {
    scope: "highLow",
    teaching: request.teaching,
    language: request.language,
    input,
    result: highLowContextResult(calculated),
  };
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `highLowClaimsInstruction` the claims this result allows (rules 23 and 27).
 */
export const highLowInstructions = [
  "Interpret MA-21's high-low method in `context.result` for an accountant, in plain text only.",
  "Each row of `input.rows` is one period's activity x and total mixed cost y in yuan.",
  "`high` and `low` are the periods (numbered from 1) of highest and lowest activity;",
  "`variableRate` is b = (y high − y low) / (x high − x low) to four places, `fixedCost` is",
  "a = y high − b·x high to the cent, and `forecastCost` is y0 = a + b·x0 for",
  "`input.forecast`, from the unrounded a and b and rounded once (null when no forecast is entered).",
  "Answer in this order: how the high and low points are chosen, then b, then a, then the",
  "forecast if any. Say only the claims listed at the end of this instruction about b's sign,",
  "a's sign, whether the high and low points are also the cost extremes and the forecast's range.",
  "Never say the high-low method uses all the data, a negative b means economies of scale, a",
  "negative a means a loss, the forecast is computed from the shown a and b, or the high-low",
  "method is more accurate than regression. Do not discuss regression or posting. Amounts are",
  "decimal strings.",
].join(" ");

/** The claims this result allows: the claim words for `result.claims`, in the answer's order. */
export function highLowClaimsInstruction(result: HighLowContextResult): string {
  const text = highLowClaimText("en", result.claims, {
    variableRate: result.variableRate,
    fixedCost: result.fixedCost,
    lowActivity: result.low.activity,
    highActivity: result.high.activity,
  });
  const allowed = [text.extremes, text.variable, text.fixed, text.prediction].filter(Boolean);
  return `Claims allowed for this result: ${allowed.join(" ")}`;
}

/** FAMA-51 (D1166): the registry entry; one row; there is no refusal, only field problems. */
export const highLowScope = {
  accepts: acceptsHighLow,
  read: readHighLowContext,
  rows: () => 1,
  maxRows: 1,
  refusal: () => undefined,
  claims: (context: AiInterpretContext) =>
    context.scope === "highLow" ? highLowClaimsInstruction(context.result) : "",
};
