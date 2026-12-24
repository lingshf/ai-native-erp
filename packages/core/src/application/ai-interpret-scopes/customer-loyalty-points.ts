import {
  type CustomerLoyaltyPointsContextResult,
  type CustomerLoyaltyPointsInput,
  type CustomerLoyaltyPointsInvalid,
  calculateCustomerLoyaltyPoints,
  customerLoyaltyPointsClaimFigures,
  customerLoyaltyPointsClaimText,
  customerLoyaltyPointsContextResult,
  customerLoyaltyPointsInputSchema,
  customerLoyaltyPointsMethodText,
  customerLoyaltyPointsTeaching,
} from "../customer-loyalty-points.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-92 `customerLoyaltyPoints` (D1347): the only keys sent for this scope. The request's input
 * as it passed the strict schema and the whitelisted result the server recomputes from it with
 * the page's own function, its `claims` included (ten keys); or the whole-set rule it breaks,
 * which is refused before the model is asked (as FA-44's).
 */
export interface CustomerLoyaltyPointsContext {
  readonly scope: "customerLoyaltyPoints";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: CustomerLoyaltyPointsInput;
  readonly result: CustomerLoyaltyPointsContextResult | CustomerLoyaltyPointsInvalid;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function customerLoyaltyPointsInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "customerLoyaltyPoints") return undefined;
  const parsed = customerLoyaltyPointsInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the eight inputs, every field rule met; the whole-set rules are judged later. */
export function acceptsCustomerLoyaltyPoints(request: AiInterpretRequest): boolean {
  return customerLoyaltyPointsInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1347). */
export async function readCustomerLoyaltyPointsContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<CustomerLoyaltyPointsContext> {
  const input = customerLoyaltyPointsInputOf(request);
  const calculated = input ? calculateCustomerLoyaltyPoints(input) : undefined;
  if (!input || !calculated || calculated.status === "fieldIssues")
    throw new TypeError("customerLoyaltyPoints scope expected");
  return {
    scope: "customerLoyaltyPoints",
    teaching: request.teaching,
    language: request.language,
    input,
    result:
      calculated.status === "invalid" ? calculated : customerLoyaltyPointsContextResult(calculated),
  };
}

/** The whole-set rule's issue, which the model must not be asked about; undefined otherwise. */
export function customerLoyaltyPointsRefusal(context: AiInterpretContext) {
  if (context.scope !== "customerLoyaltyPoints" || !("status" in context.result)) return undefined;
  return context.result.issues.map(({ path, code }) => ({ path: [...path], code }));
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `customerLoyaltyPointsClaimsInstruction` the claims this result allows.
 */
export const customerLoyaltyPointsInstructions = [
  "Interpret FA-45's allocation of a transaction price to customer loyalty points in",
  "`context.result` for an accountant, in plain text only. `input.contractPrice` is the price",
  "of the goods sold with the points, `goodsStandalonePrice` the goods' stand-alone price;",
  "`pointsGranted` points were granted, each with a stand-alone value of `pointValue`, and",
  "`expectedRedemptionRate` percent are expected to be redeemed; at period end `pointsRedeemed`",
  "points have been redeemed of `expectedTotalRedemption` expected in total, and",
  "`priorPointsRevenue` is the points revenue recognised in earlier periods.",
  "`result.pointsStandalonePrice` = points granted × point value × redemption rate;",
  "`standaloneTotal` adds the goods' stand-alone price; `goodsAllocated` and `pointsAllocated`",
  "share the contract price by those stand-alone prices, `ratios` being each share in percent;",
  "`cumulativeRevenue` = the amount allocated to the points × redeemed ÷ expected redemptions,",
  "`currentRevenue` = cumulative less the revenue recognised before, and `contractLiability` =",
  "the amount allocated to the points less cumulative. Each figure is rounded on its own from",
  "its exact value, so shown rows may differ from their totals by 0.01. Answer in this order",
  "(D1347): the facts (the eight inputs); the method sentence and the claims listed at the end",
  "of this instruction; then the principles. Say only those claims. Never judge the redemption",
  "rate or the loyalty scheme, never discuss journal entries, variable consideration, the",
  "expected value or returns, and give no advice or assurance. Do not discuss posting. Figures",
  "are decimal strings.",
  ...customerLoyaltyPointsTeaching("en"),
].join(" ");

/** The claims this result allows: the method and claim words, in order. */
export function customerLoyaltyPointsClaimsInstruction(
  input: CustomerLoyaltyPointsInput,
  result: CustomerLoyaltyPointsContextResult,
) {
  const figures = customerLoyaltyPointsClaimFigures(result, input);
  const text = [
    customerLoyaltyPointsMethodText("en", figures),
    ...customerLoyaltyPointsClaimText("en", result.claims, figures),
  ];
  return `Claims allowed for this result: ${text.join(" ")}`;
}

/** FAMA-92 (D1347): the registry entry; one row; the whole-set rules are refused (as FA-44's). */
export const customerLoyaltyPointsScope = {
  accepts: acceptsCustomerLoyaltyPoints,
  read: readCustomerLoyaltyPointsContext,
  rows: () => 1,
  maxRows: 1,
  refusal: customerLoyaltyPointsRefusal,
  claims: (context: AiInterpretContext) =>
    context.scope === "customerLoyaltyPoints" && !("status" in context.result)
      ? customerLoyaltyPointsClaimsInstruction(context.input, context.result)
      : "",
};
