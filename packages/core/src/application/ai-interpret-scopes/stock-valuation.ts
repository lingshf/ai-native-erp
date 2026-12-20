import {
  calculateStockValuation,
  type StockValuationContextResult,
  type StockValuationInput,
  type StockValuationInvalid,
  stockValuationClaimFigures,
  stockValuationClaimText,
  stockValuationContextResult,
  stockValuationFieldText,
  stockValuationInputSchema,
  stockValuationTeaching,
} from "../stock-valuation.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-72 `stockValuation` (D1290): the only keys sent for this scope. The request's input as it
 * passed the strict schema and the whitelisted result the server recomputes from it with the
 * page's own function, its `claims` included; or the whole-set rule it breaks, which is refused
 * before the model is asked (as MA-29's).
 */
export interface StockValuationContext {
  readonly scope: "stockValuation";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: StockValuationInput;
  readonly result: StockValuationContextResult | StockValuationInvalid;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function stockValuationInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "stockValuation") return undefined;
  const parsed = stockValuationInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the four inputs, every field rule met; the whole-set rule is judged later. */
export function acceptsStockValuation(request: AiInterpretRequest): boolean {
  return stockValuationInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1290). */
export async function readStockValuationContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<StockValuationContext> {
  const input = stockValuationInputOf(request);
  const calculated = input ? calculateStockValuation(input) : undefined;
  if (!input || !calculated || calculated.status === "fieldIssues")
    throw new TypeError("stockValuation scope expected");
  return {
    scope: "stockValuation",
    teaching: request.teaching,
    language: request.language,
    input,
    result: calculated.status === "invalid" ? calculated : stockValuationContextResult(calculated),
  };
}

/** The whole-set rule's issue, which the model must not be asked about; undefined otherwise. */
export function stockValuationRefusal(context: AiInterpretContext) {
  if (context.scope !== "stockValuation" || !("status" in context.result)) return undefined;
  return context.result.issues.map(({ path, code }) => ({ path: [...path], code }));
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `stockValuationClaimsInstruction` the claims this result allows (rules 23, 27).
 */
export const stockValuationInstructions = [
  "Interpret MA-31's share valuation in `context.result` for an accountant, in plain text only.",
  "`input.dividend` is the latest dividend per share, `growthRate` the constant yearly dividend",
  "growth rate and `requiredReturn` the required return, both percentages, and `price` the",
  "market price. `result.nextDividend` is the latest dividend grown by one year, `shareValue`",
  "next year's dividend divided by the required return less the growth rate (with zero growth,",
  "the yearly dividend divided by the required return), and `valueLessPrice` the value less the",
  "price (negative is below the price). Amounts are yuan. Answer in this order (D1290): the facts",
  "(the four inputs); the claims listed at the end of this instruction; next year's dividend;",
  "then the principles. Say each amount once. Say only those claims. Never discuss bond",
  "valuation, two-stage, non-constant or negative growth, the expected return or internal rate",
  "of return, preferred shares, the price-earnings ratio, or transaction costs and taxes; never",
  "say a share is worth buying because its growth rate is high. Do not discuss posting. Figures",
  "are decimal strings.",
  ...stockValuationTeaching("en"),
].join(" ");

/** The claims this result allows: the claim words for `result.claims`, in the answer's order. */
export function stockValuationClaimsInstruction(
  input: StockValuationInput,
  result: StockValuationContextResult,
) {
  const figures = stockValuationClaimFigures(result, {
    growthRate: stockValuationFieldText(input.growthRate),
    requiredReturn: stockValuationFieldText(input.requiredReturn),
    price: stockValuationFieldText(input.price),
  });
  const text = stockValuationClaimText("en", result.claims, figures);
  return `Claims allowed for this result: ${text.join(" ")}`;
}

/** FAMA-72 (D1290): the registry entry; one row; the whole-set rule is refused (as MA-29's). */
export const stockValuationScope = {
  accepts: acceptsStockValuation,
  read: readStockValuationContext,
  rows: () => 1,
  maxRows: 1,
  refusal: stockValuationRefusal,
  claims: (context: AiInterpretContext) =>
    context.scope === "stockValuation" && !("status" in context.result)
      ? stockValuationClaimsInstruction(context.input, context.result)
      : "",
};
