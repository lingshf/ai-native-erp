import {
  calculateShareBasedPayment,
  type ShareBasedPaymentContextResult,
  type ShareBasedPaymentInput,
  shareBasedPaymentClaimFigures,
  shareBasedPaymentClaimText,
  shareBasedPaymentContextResult,
  shareBasedPaymentInputSchema,
  shareBasedPaymentPrinciple,
} from "../share-based-payment.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-58 `shareBasedPayment` (D1217): the only keys sent for this scope. The request's input as
 * it passed the strict schema and the whitelisted result the server recomputes from it with the
 * page's own function, its `claims` included.
 */
export interface ShareBasedPaymentContext {
  readonly scope: "shareBasedPayment";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: ShareBasedPaymentInput;
  readonly result: ShareBasedPaymentContextResult;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function shareBasedPaymentInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "shareBasedPayment") return undefined;
  const parsed = shareBasedPaymentInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the nine inputs, the year rows sized by n, every field and cross-field rule met. */
export function acceptsShareBasedPayment(request: AiInterpretRequest): boolean {
  return shareBasedPaymentInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1217). */
export async function readShareBasedPaymentContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<ShareBasedPaymentContext> {
  const input = shareBasedPaymentInputOf(request);
  const calculated = input ? calculateShareBasedPayment(input) : undefined;
  if (!input || calculated?.status !== "calculated")
    throw new TypeError("shareBasedPayment scope expected");
  return {
    scope: "shareBasedPayment",
    teaching: request.teaching,
    language: request.language,
    input,
    result: shareBasedPaymentContextResult(calculated),
  };
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `shareBasedPaymentClaimsInstruction` the claims this result allows (rules 23, 27).
 */
export const shareBasedPaymentInstructions = [
  "Interpret FA-29's equity-settled share options with a service condition in `context.result`",
  "for an accountant, in plain text only. `input` holds the grant-date fair value per option FV",
  "and the exercise price and par value per share in yuan, the options per person Q, the",
  "grantees G, the vesting years n, each year end's cumulative leavers `left` (L) and expected",
  "total leavers `expected` (P, none in the last year) and the persons exercising M. Each year's",
  "`vesting` is G − P (G − L in the last year); `cumulative` = FV × Q × vesting × year ÷ n,",
  "rounded once to 0.01; `expense` is the exact difference from the prior year and may be",
  "negative; `totalExpense` = FV × Q × `vested`. `exercise` (null when M is 0) holds the shares,",
  "the cash received, the transfer out of capital reserve (other), the share capital, the share",
  "premium and the remaining capital reserve (other). Answer in this order (D1219): the fair",
  "value and the options granted; one line per year with its vesting count and cumulative cost,",
  "adding the expense only when it is not negative (a reversal year's amount is said once, in",
  "the reversal claim); the reversal claim listed at the end of this instruction, as one",
  "sentence; that the expenses sum to the total cost for the persons who vested, with no",
  "amounts; the exercise entry without the transfer-out line (the exercise claim states that",
  "amount), then the exercise claim; then the principles. Say only those claims. Never say a",
  "revision changes earlier years' expense, that the expense is the same each year, that the",
  "share price changes the cost, that the expense affects cash flow or requires paying cash,",
  "that the cost can be revised after vesting, or anything about income tax or option pricing",
  "models. Do not discuss posting. Figures are decimal strings.",
  shareBasedPaymentPrinciple("en"),
].join(" ");

/** The claims this result allows: the claim words for `result.claims`, in the answer's order. */
export function shareBasedPaymentClaimsInstruction({
  input,
  result,
}: Pick<ShareBasedPaymentContext, "input" | "result">): string {
  const text = shareBasedPaymentClaimText(
    "en",
    result.claims,
    shareBasedPaymentClaimFigures(result, input),
  );
  return `Claims allowed for this result: ${text.reversal} ${text.exercise}`;
}

/** FAMA-58 (D1217): the registry entry; one row; there is no refusal, only field problems. */
export const shareBasedPaymentScope = {
  accepts: acceptsShareBasedPayment,
  read: readShareBasedPaymentContext,
  rows: () => 1,
  maxRows: 1,
  refusal: () => undefined,
  claims: (context: AiInterpretContext) =>
    context.scope === "shareBasedPayment" ? shareBasedPaymentClaimsInstruction(context) : "",
};
