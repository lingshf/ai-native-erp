import {
  type BondValuationContextResult,
  type BondValuationInput,
  bondValuationClaimFigures,
  bondValuationClaimText,
  bondValuationContextResult,
  bondValuationFieldText,
  bondValuationInputSchema,
  bondValuationTeaching,
  calculateBondValuation,
} from "../bond-valuation.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-71 `bondValuation` (D1285): the only keys sent for this scope. The request's input as it
 * passed the strict schema and the whitelisted result the server recomputes from it with the
 * page's own function, its `claims` included. There is no whole-set rule, so nothing is refused.
 */
export interface BondValuationContext {
  readonly scope: "bondValuation";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: BondValuationInput;
  readonly result: BondValuationContextResult;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function bondValuationInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "bondValuation") return undefined;
  const parsed = bondValuationInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the five inputs, every field rule met. */
export function acceptsBondValuation(request: AiInterpretRequest): boolean {
  return bondValuationInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1285). */
export async function readBondValuationContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<BondValuationContext> {
  const input = bondValuationInputOf(request);
  const calculated = input ? calculateBondValuation(input) : undefined;
  if (!input || calculated?.status !== "calculated")
    throw new TypeError("bondValuation scope expected");
  return {
    scope: "bondValuation",
    teaching: request.teaching,
    language: request.language,
    input,
    result: bondValuationContextResult(calculated),
  };
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `bondValuationClaimsInstruction` the claims this result allows (rules 23, 27).
 */
export const bondValuationInstructions = [
  "Interpret MA-30's bond valuation in `context.result` for an accountant, in plain text only.",
  "The bond pays interest once a year and repays the principal at maturity. `input.faceValue`",
  "is the face value, `couponRate` the coupon rate and `discountRate` the required return, both",
  "percentages; `years` is the whole-year term and `price` the market price. `result.annualInterest`",
  "is the face value times the coupon rate, `interestPresentValue` and `principalPresentValue`",
  "the present values of the yearly interest and of the principal at the discount rate,",
  "`bondValue` their sum, and `valueLessPrice` the bond value less the price (negative is below",
  "the price). Amounts are yuan. Answer in this order (D1285): the facts (the five inputs); the",
  "claims listed at the end of this instruction; the annual interest and the two present values;",
  "then the principles. Say each amount once. Say only those claims. Never discuss the yield to",
  "maturity, half-yearly coupons or interest paid in one sum at maturity, stock valuation,",
  "interest rate risk, duration or credit ratings, or transaction costs and taxes; never say a",
  "bond is not worth buying because it is valued at a discount or a premium: the two claims are",
  "separate judgements. Do not discuss posting. Figures are decimal strings.",
  ...bondValuationTeaching("en"),
].join(" ");

/** The claims this result allows: the claim words for `result.claims`, in the answer's order. */
export function bondValuationClaimsInstruction({ input, result }: BondValuationContext) {
  const figures = bondValuationClaimFigures(result, {
    faceValue: bondValuationFieldText("faceValue", input.faceValue),
    price: bondValuationFieldText("price", input.price),
  });
  const text = bondValuationClaimText("en", result.claims, figures);
  return `Claims allowed for this result: ${text.join(" ")}`;
}

/** FAMA-71 (D1285): the registry entry; one row; nothing is refused. */
export const bondValuationScope = {
  accepts: acceptsBondValuation,
  read: readBondValuationContext,
  rows: () => 1,
  maxRows: 1,
  claims: (context: AiInterpretContext) =>
    context.scope === "bondValuation" ? bondValuationClaimsInstruction(context) : "",
};
