import {
  calculateEnterpriseValuation,
  type EnterpriseValuationContextResult,
  type EnterpriseValuationInput,
  type EnterpriseValuationInvalid,
  enterpriseValuationClaimFigures,
  enterpriseValuationClaimText,
  enterpriseValuationContextResult,
  enterpriseValuationFieldText,
  enterpriseValuationInputSchema,
  enterpriseValuationTeaching,
} from "../enterprise-valuation.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-73 `enterpriseValuation` (D1299): the only keys sent for this scope. The request's input as
 * it passed the strict schema and the whitelisted result the server recomputes from it with the
 * page's own function, its `claims` included; or the whole-set rule it breaks, which is refused
 * before the model is asked (as MA-31's).
 */
export interface EnterpriseValuationContext {
  readonly scope: "enterpriseValuation";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: EnterpriseValuationInput;
  readonly result: EnterpriseValuationContextResult | EnterpriseValuationInvalid;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function enterpriseValuationInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "enterpriseValuation") return undefined;
  const parsed = enterpriseValuationInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the six inputs, every field rule met; the whole-set rule is judged later. */
export function acceptsEnterpriseValuation(request: AiInterpretRequest): boolean {
  return enterpriseValuationInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1299). */
export async function readEnterpriseValuationContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<EnterpriseValuationContext> {
  const input = enterpriseValuationInputOf(request);
  const calculated = input ? calculateEnterpriseValuation(input) : undefined;
  if (!input || !calculated || calculated.status === "fieldIssues")
    throw new TypeError("enterpriseValuation scope expected");
  return {
    scope: "enterpriseValuation",
    teaching: request.teaching,
    language: request.language,
    input,
    result:
      calculated.status === "invalid" ? calculated : enterpriseValuationContextResult(calculated),
  };
}

/** The whole-set rule's issue, which the model must not be asked about; undefined otherwise. */
export function enterpriseValuationRefusal(context: AiInterpretContext) {
  if (context.scope !== "enterpriseValuation" || !("status" in context.result)) return undefined;
  return context.result.issues.map(({ path, code }) => ({ path: [...path], code }));
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `enterpriseValuationClaimsInstruction` the claims this result allows (rules 23, 27).
 */
export const enterpriseValuationInstructions = [
  "Interpret MA-32's entity valuation in `context.result` for an accountant, in plain text only.",
  "`input.fcf1`, `fcf2` and `fcf3` are the free cash flows of forecast years 1 to 3 (the first",
  "two may be negative), `wacc` the weighted average cost of capital and `growthRate` the",
  "perpetual growth rate after year 3, both percentages, and `netDebt` the net debt (negative",
  "when financial assets exceed financial liabilities). `result.presentValue1` to `presentValue3`",
  "are each year's cash flow discounted at the cost of capital, `forecastPresentValue` their sum,",
  "`terminalValue` year 3's cash flow times one plus the growth rate divided by the cost of",
  "capital less the growth rate, `terminalPresentValue` its value at the start of year 1 from the",
  "exact terminal value, `entityValue` the forecast and terminal present values together, and",
  "`equityValue` the entity value less net debt. Amounts are yuan and signed. Answer in this order",
  "(D1299): the facts (the six inputs); the claims listed at the end of this instruction; the",
  "present values by year and the terminal value; then the principles. Say each amount once. Say",
  "only those claims. Never discuss share value or dividends, the equity cash flow model, the",
  "price-earnings, price-to-book or price-to-sales ratios or other relative valuation, multi-stage",
  "or negative growth, whether to invest or acquire, or how well the business is run; never say",
  "the valuation is unreliable because the terminal value dominates. Do not discuss posting.",
  "Figures are decimal strings.",
  ...enterpriseValuationTeaching("en"),
].join(" ");

/** The claims this result allows: the claim words for `result.claims`, in the answer's order. */
export function enterpriseValuationClaimsInstruction(
  input: EnterpriseValuationInput,
  result: EnterpriseValuationContextResult,
) {
  const figures = enterpriseValuationClaimFigures(
    result,
    enterpriseValuationFieldText(input.netDebt),
  );
  const text = enterpriseValuationClaimText("en", result.claims, figures);
  return `Claims allowed for this result: ${text.join(" ")}`;
}

/** FAMA-73 (D1299): the registry entry; one row; the whole-set rule is refused (as MA-31's). */
export const enterpriseValuationScope = {
  accepts: acceptsEnterpriseValuation,
  read: readEnterpriseValuationContext,
  rows: () => 1,
  maxRows: 1,
  refusal: enterpriseValuationRefusal,
  claims: (context: AiInterpretContext) =>
    context.scope === "enterpriseValuation" && !("status" in context.result)
      ? enterpriseValuationClaimsInstruction(context.input, context.result)
      : "",
};
