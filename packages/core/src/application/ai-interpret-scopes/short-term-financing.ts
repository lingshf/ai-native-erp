import {
  calculateShortTermFinancing,
  type ShortTermFinancingContextResult,
  type ShortTermFinancingInput,
  type ShortTermFinancingInvalid,
  shortTermFinancingClaimFigures,
  shortTermFinancingClaimText,
  shortTermFinancingContextResult,
  shortTermFinancingInputSchema,
  shortTermFinancingTeaching,
} from "../short-term-financing.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-81 `shortTermFinancing` (D1319): the only keys sent for this scope. The request's input as
 * it passed the strict schema and the whitelisted result the server recomputes from it with the
 * page's own function, its `claims` included; or the whole-set rule it breaks, which is refused
 * before the model is asked (as MA-36's).
 */
export interface ShortTermFinancingContext {
  readonly scope: "shortTermFinancing";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: ShortTermFinancingInput;
  readonly result: ShortTermFinancingContextResult | ShortTermFinancingInvalid;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function shortTermFinancingInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "shortTermFinancing") return undefined;
  const parsed = shortTermFinancingInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the five inputs, every field rule met; the whole-set rule is judged later. */
export function acceptsShortTermFinancing(request: AiInterpretRequest): boolean {
  return shortTermFinancingInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1319). */
export async function readShortTermFinancingContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<ShortTermFinancingContext> {
  const input = shortTermFinancingInputOf(request);
  const calculated = input ? calculateShortTermFinancing(input) : undefined;
  if (!input || !calculated || calculated.status === "fieldIssues")
    throw new TypeError("shortTermFinancing scope expected");
  return {
    scope: "shortTermFinancing",
    teaching: request.teaching,
    language: request.language,
    input,
    result:
      calculated.status === "invalid" ? calculated : shortTermFinancingContextResult(calculated),
  };
}

/** The whole-set rule's issue, which the model must not be asked about; undefined otherwise. */
export function shortTermFinancingRefusal(context: AiInterpretContext) {
  if (context.scope !== "shortTermFinancing" || !("status" in context.result)) return undefined;
  return context.result.issues.map(({ path, code }) => ({ path: [...path], code }));
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `shortTermFinancingClaimsInstruction` the claim this result allows (rules 23, 27).
 */
export const shortTermFinancingInstructions = [
  "Interpret MA-37's short-term financing choice in `context.result` for a manager, in plain",
  "text only. `input.discountRate` is the supplier's cash discount in percent, `discountDays`",
  "the discount period and `creditDays` the credit period in days, `loanRate` the bank loan's",
  "nominal yearly rate in percent and `compensatingBalance` the compensating balance the bank",
  "requires, in percent of the loan. `result.forgoCost` is the yearly cost of forgoing the",
  "discount, d ÷ (1 − d) × 360 ÷ (credit days − discount days); `usableShare` the share of the",
  "loan the company can use, 1 − the compensating balance; `effectiveLoanRate` the effective",
  "loan rate, the nominal rate ÷ that share; all in percent on a 360-day year, interest paid at",
  "maturity. Each is rounded on its own from exact values, and the claim is judged on the exact",
  "values, so equal shown rates may still differ. Answer in this order (D1319): the facts (the",
  "five inputs); the method sentence and the claim listed at the end of this instruction; then",
  "the principles. Say only that claim. Never discuss discounted or add-on interest, revolving",
  "credit commitment fees, how much to borrow or when to repay, the seller's credit policy",
  "(receivables' opportunity cost, bad debts, collection costs) or the optimal cash balance, and",
  "never call any choice best or better. Do not discuss posting. Figures are decimal strings.",
  ...shortTermFinancingTeaching("en"),
].join(" ");

/** The claim this result allows: the method and claim words for `result`, in the answer's order. */
export function shortTermFinancingClaimsInstruction(
  input: ShortTermFinancingInput,
  result: ShortTermFinancingContextResult,
) {
  const figures = shortTermFinancingClaimFigures(result, input);
  const text = shortTermFinancingClaimText("en", result.claims, figures);
  return `Claims allowed for this result: ${text.join(" ")}`;
}

/** FAMA-81 (D1319): the registry entry; one row; the whole-set rule is refused (as MA-36's). */
export const shortTermFinancingScope = {
  accepts: acceptsShortTermFinancing,
  read: readShortTermFinancingContext,
  rows: () => 1,
  maxRows: 1,
  refusal: shortTermFinancingRefusal,
  claims: (context: AiInterpretContext) =>
    context.scope === "shortTermFinancing" && !("status" in context.result)
      ? shortTermFinancingClaimsInstruction(context.input, context.result)
      : "",
};
