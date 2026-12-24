import {
  calculateSalesWithRightOfReturn,
  type SalesWithRightOfReturnContextResult,
  type SalesWithRightOfReturnInput,
  type SalesWithRightOfReturnInvalid,
  salesWithRightOfReturnClaimFigures,
  salesWithRightOfReturnClaimText,
  salesWithRightOfReturnContextResult,
  salesWithRightOfReturnInputSchema,
  salesWithRightOfReturnMethodText,
  salesWithRightOfReturnTeaching,
  salesWithRightOfReturnTotalText,
} from "../sales-with-right-of-return.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-94 `salesWithRightOfReturn` (D1352): the only keys sent for this scope. The request's input
 * as it passed the strict schema and the whitelisted result the server recomputes from it with
 * the page's own function, its `claims` included (17 keys); or the whole-set rule it breaks,
 * which is refused before the model is asked (as FA-45's).
 */
export interface SalesWithRightOfReturnContext {
  readonly scope: "salesWithRightOfReturn";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: SalesWithRightOfReturnInput;
  readonly result: SalesWithRightOfReturnContextResult | SalesWithRightOfReturnInvalid;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function salesWithRightOfReturnInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "salesWithRightOfReturn") return undefined;
  const parsed = salesWithRightOfReturnInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the six inputs, every field rule met; the whole-set rule is judged later. */
export function acceptsSalesWithRightOfReturn(request: AiInterpretRequest): boolean {
  return salesWithRightOfReturnInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1352). */
export async function readSalesWithRightOfReturnContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<SalesWithRightOfReturnContext> {
  const input = salesWithRightOfReturnInputOf(request);
  const calculated = input ? calculateSalesWithRightOfReturn(input) : undefined;
  if (!input || !calculated || calculated.status === "fieldIssues")
    throw new TypeError("salesWithRightOfReturn scope expected");
  return {
    scope: "salesWithRightOfReturn",
    teaching: request.teaching,
    language: request.language,
    input,
    result:
      calculated.status === "invalid"
        ? calculated
        : salesWithRightOfReturnContextResult(calculated),
  };
}

/** The whole-set rule's issue, which the model must not be asked about; undefined otherwise. */
export function salesWithRightOfReturnRefusal(context: AiInterpretContext) {
  if (context.scope !== "salesWithRightOfReturn" || !("status" in context.result)) return undefined;
  return context.result.issues.map(({ path, code }) => ({ path: [...path], code }));
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `salesWithRightOfReturnClaimsInstruction` the claims this result allows.
 */
export const salesWithRightOfReturnInstructions = [
  "Interpret FA-46's sale with a right of return in `context.result` for an accountant, in plain",
  "text only. `input.quantitySold` units were sold at `unitPrice` each with a cost of `unitCost`",
  "each, excluding sales tax; `expectedReturnRate` percent were expected back at sale and",
  "`revisedReturnRate` percent at the balance sheet date; `unitsReturned` units came back by the",
  "end of the return period. `result.refundLiabilityAtSale` and `returnAssetAtSale` = the sales",
  "value and the cost × the rate at sale; `revenueAtSale` and `costAtSale` are the rest.",
  "`refundLiability` and `returnAsset` are the same at the revised rate, `refundLiabilityChange`",
  "and `returnAssetChange` the change, and `revenueChange` and `costChange` its opposite.",
  "`refundsPaid` and `returnedGoodsCost` = units returned × the unit price and cost;",
  "`refundLiabilityLeft` and `returnAssetLeft` = the balance less those, the adjustment to revenue",
  "and cost when returns end; `cumulativeRevenue` and `cumulativeCost` = the units kept × the unit",
  "price and cost. Changes and the amounts left may be negative. Each figure is rounded on its own",
  "from its exact value, so shown rows may differ from their totals by 0.01. Answer in this order",
  "(D1352): the facts (the six inputs); the method sentence and the claims listed at the end of",
  "this instruction; the revenue and cost in total; then the principles. Say only those claims.",
  "Never judge the return rates, never discuss journal entries, variable consideration, the",
  "expected value, loyalty points, provisions, sales tax or bad debts, and give no advice or",
  "assurance. Do not discuss posting. Figures are decimal strings.",
  ...salesWithRightOfReturnTeaching("en"),
].join(" ");

/** The claims this result allows: the method, claim and total words, in order. */
export function salesWithRightOfReturnClaimsInstruction(
  input: SalesWithRightOfReturnInput,
  result: SalesWithRightOfReturnContextResult,
) {
  const figures = salesWithRightOfReturnClaimFigures(result, input);
  const text = [
    salesWithRightOfReturnMethodText("en", figures),
    ...salesWithRightOfReturnClaimText("en", result.claims, figures),
    salesWithRightOfReturnTotalText("en", figures),
  ];
  return `Claims allowed for this result: ${text.join(" ")}`;
}

/** FAMA-94 (D1352): the registry entry; one row; the whole-set rule is refused (as FA-45's). */
export const salesWithRightOfReturnScope = {
  accepts: acceptsSalesWithRightOfReturn,
  read: readSalesWithRightOfReturnContext,
  rows: () => 1,
  maxRows: 1,
  refusal: salesWithRightOfReturnRefusal,
  claims: (context: AiInterpretContext) =>
    context.scope === "salesWithRightOfReturn" && !("status" in context.result)
      ? salesWithRightOfReturnClaimsInstruction(context.input, context.result)
      : "",
};
