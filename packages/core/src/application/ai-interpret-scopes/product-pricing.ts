import {
  calculateProductPricing,
  type ProductPricingContextResult,
  type ProductPricingInput,
  productPricingClaimFigures,
  productPricingClaimText,
  productPricingContextResult,
  productPricingFieldText,
  productPricingInputSchema,
  productPricingTeaching,
} from "../product-pricing.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-76 `productPricing` (D1310): the only keys sent for this scope. The request's input as it
 * passed the strict schema and the whitelisted result the server recomputes from it with the
 * page's own function, its `claims` included. There is no whole-set rule, so nothing is refused.
 */
export interface ProductPricingContext {
  readonly scope: "productPricing";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: ProductPricingInput;
  readonly result: ProductPricingContextResult;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function productPricingInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "productPricing") return undefined;
  const parsed = productPricingInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the nine inputs, every field rule met. */
export function acceptsProductPricing(request: AiInterpretRequest): boolean {
  return productPricingInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1310). */
export async function readProductPricingContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<ProductPricingContext> {
  const input = productPricingInputOf(request);
  const calculated = input ? calculateProductPricing(input) : undefined;
  if (!input || calculated?.status !== "calculated")
    throw new TypeError("productPricing scope expected");
  return {
    scope: "productPricing",
    teaching: request.teaching,
    language: request.language,
    input,
    result: productPricingContextResult(calculated),
  };
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `productPricingClaimsInstruction` the claims this result allows (rules 23, 27).
 */
export const productPricingInstructions = [
  "Interpret MA-33's product pricing in `context.result` for an accountant, in plain text only.",
  "`input.directMaterials`, `directLabour` and `variableOverhead` are the unit direct materials,",
  "direct labour and variable overhead, `fixedOverhead` the total fixed overhead and `quantity`",
  "the whole number of units produced; `fullCostMarkup` and `variableCostMarkup` are the two",
  "markups, `targetPrice` the target price and `targetMargin` the target profit margin on the",
  "price, all three rates percentages. `result.unitVariableCost` is the three unit costs together,",
  "`unitFixedOverhead` the fixed overhead per unit, `unitManufacturingCost` the two together,",
  "`fullCostPlusPrice` the unit manufacturing cost marked up by the full-cost markup,",
  "`variableCostPlusPrice` the unit variable cost marked up by the variable-cost markup,",
  "`unitTargetProfit` the target price times the target margin, `targetCost` the target price",
  "less that profit, and `costGap` the unit manufacturing cost less the target cost (negative is",
  "below it). Selling and administrative costs are not in the unit cost. Amounts are yuan. Answer",
  "in this order (D1310): the facts (the nine inputs); the claims listed at the end of this",
  "instruction; the unit variable cost and the variable-cost-plus price; then the principles. Say",
  "each amount once. Say only those claims. Never discuss internal transfer prices; never say the",
  "product should be priced at any figure, or that the price should be cut, the product dropped",
  "or an order accepted; never discuss demand elasticity, competitors or price discrimination, or",
  "the amount of selling and administrative costs, or how well the business is run; never say a",
  "price above the target price cannot sell. Do not discuss posting. Figures are decimal strings.",
  ...productPricingTeaching("en"),
].join(" ");

/** The claims this result allows: the claim words for `result.claims`, in the answer's order. */
export function productPricingClaimsInstruction({ input, result }: ProductPricingContext) {
  const targetPrice = productPricingFieldText("targetPrice", input.targetPrice);
  const figures = productPricingClaimFigures(result, targetPrice);
  const text = productPricingClaimText("en", result.claims, figures);
  return `Claims allowed for this result: ${text.join(" ")}`;
}

/** FAMA-76 (D1310): the registry entry; one row; nothing is refused (no whole-set rule). */
export const productPricingScope = {
  accepts: acceptsProductPricing,
  read: readProductPricingContext,
  rows: () => 1,
  maxRows: 1,
  claims: (context: AiInterpretContext) =>
    context.scope === "productPricing" ? productPricingClaimsInstruction(context) : "",
};
