import {
  calculateOptionValuation,
  type OptionValuationContextResult,
  type OptionValuationInput,
  type OptionValuationInvalid,
  optionValuationClaimFigures,
  optionValuationClaimInputs,
  optionValuationClaimText,
  optionValuationContextResult,
  optionValuationInputSchema,
  optionValuationTeaching,
} from "../option-valuation.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-78 `optionValuation` (D1312): the only keys sent for this scope. The request's input as it
 * passed the strict schema and the whitelisted result the server recomputes from it with the
 * page's own function, its `claims` included; or the whole-set rule it breaks, which is refused
 * before the model is asked (as FA-38's).
 */
export interface OptionValuationContext {
  readonly scope: "optionValuation";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: OptionValuationInput;
  readonly result: OptionValuationContextResult | OptionValuationInvalid;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function optionValuationInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "optionValuation") return undefined;
  const parsed = optionValuationInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the five inputs, every field rule met; the whole-set rule is judged later. */
export function acceptsOptionValuation(request: AiInterpretRequest): boolean {
  return optionValuationInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1312). */
export async function readOptionValuationContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<OptionValuationContext> {
  const input = optionValuationInputOf(request);
  const calculated = input ? calculateOptionValuation(input) : undefined;
  if (!input || !calculated || calculated.status === "fieldIssues")
    throw new TypeError("optionValuation scope expected");
  return {
    scope: "optionValuation",
    teaching: request.teaching,
    language: request.language,
    input,
    result: calculated.status === "invalid" ? calculated : optionValuationContextResult(calculated),
  };
}

/** The whole-set rule's issue, which the model must not be asked about; undefined otherwise. */
export function optionValuationRefusal(context: AiInterpretContext) {
  if (context.scope !== "optionValuation" || !("status" in context.result)) return undefined;
  return context.result.issues.map(({ path, code }) => ({ path: [...path], code }));
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `optionValuationClaimsInstruction` the claims this result allows (rules 23, 27).
 */
export const optionValuationInstructions = [
  "Interpret MA-35's one-period binomial option valuation in `context.result` for a manager, in",
  "plain text only. `input.stockPrice` is the current stock price, `upMove` and `downMove` the",
  "percentages by which it rises or falls over the one period, `strikePrice` the exercise price of",
  "a European call and a European put on the stock, and `riskFreeRate` the risk-free rate for the",
  "one period, in percent. `result.upPrice` and `downPrice` are the stock prices at expiry,",
  "`upPayoff` and `downPayoff` the call's payoffs, `hedgeRatio` the shares bought to replicate",
  "the call, `borrowing` the amount borrowed, `callValue` the call's value, `upProbability` the",
  "risk-neutral probability of the up move, `putValue` the put's value by put-call parity,",
  "`intrinsicValue` the call's intrinsic value and `timeValue` its time value. Amounts are yuan;",
  "each figure is rounded on its own from exact values. Answer in this order (D1312): the facts",
  "(the five inputs); the claims listed at the end of this instruction; then the principles. Say",
  "each amount once. Say only those claims. Never discuss the Black-Scholes model, multi-period",
  "binomial trees, early exercise of American options, dividend adjustments, real options,",
  "implied volatility or the accounting for options (share-based payment), and never advise",
  "buying, selling or exercising an option. Do not discuss posting. Figures are decimal strings.",
  ...optionValuationTeaching("en"),
].join(" ");

/** The claims this result allows: the claim and detail words for `result`, in the answer's order. */
export function optionValuationClaimsInstruction(
  input: OptionValuationInput,
  result: OptionValuationContextResult,
) {
  const figures = optionValuationClaimFigures(result, optionValuationClaimInputs(input));
  const text = optionValuationClaimText("en", result.claims, figures);
  return `Claims allowed for this result: ${text.join(" ")}`;
}

/** FAMA-78 (D1312): the registry entry; one row; the whole-set rule is refused (as FA-38's). */
export const optionValuationScope = {
  accepts: acceptsOptionValuation,
  read: readOptionValuationContext,
  rows: () => 1,
  maxRows: 1,
  refusal: optionValuationRefusal,
  claims: (context: AiInterpretContext) =>
    context.scope === "optionValuation" && !("status" in context.result)
      ? optionValuationClaimsInstruction(context.input, context.result)
      : "",
};
