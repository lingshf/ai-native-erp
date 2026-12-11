import {
  calculateProductMix,
  productMixInputSchema,
  type ProductMixInputs,
  type ProductMixResult,
} from "@erp/core/contracts/product-mix";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-24 `productMix` (D993): the only keys sent for this scope. The request's products, capacity
 * and fixed costs as they passed the strict schema and the result the server recomputes from them
 * with the page's own function; no company, account, journal or stock ledger. A result sent by the
 * page fails the schema.
 */
export interface ProductMixContext {
  readonly scope: "productMix";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly inputs: ProductMixInputs;
  readonly result: ProductMixResult;
}

/** The well-formed inputs, or undefined; the route has already parsed them the same way (D911). */
function productMixInputsOf({ scope }: AiInterpretRequest): ProductMixInputs | undefined {
  if (scope.kind !== "productMix") return undefined;
  const parsed = productMixInputSchema.safeParse(scope.inputs);
  return parsed.success ? parsed.data : undefined;
}

/** Every field is well-formed; the 1..8 product count is the calculation's. */
export function acceptsProductMix(input: AiInterpretRequest): boolean {
  return productMixInputsOf(input) !== undefined;
}

/** Nothing is read: the context is the request's own numbers and their calculation. */
export async function readProductMixContext(
  _repo: unknown,
  input: AiInterpretRequest,
): Promise<ProductMixContext> {
  const inputs = productMixInputsOf(input);
  if (!inputs) throw new TypeError("productMix scope expected");
  return {
    scope: "productMix",
    teaching: input.teaching,
    language: input.language,
    inputs,
    result: calculateProductMix(inputs),
  };
}

/** The count problem the model must not be asked about; undefined when there is a result. */
export function productMixRefusal(context: AiInterpretContext) {
  if (context.scope !== "productMix" || context.result.status !== "invalid") return undefined;
  return context.result.issues.map(({ row, field, code }) => ({
    path: row === undefined ? [field ?? "products"] : ["products", String(row - 1), field ?? ""],
    code,
  }));
}

/**
 * What the model is told about this scope; ai-interpret.ts adds the shared rules. It states only
 * what the calculation shows (D993): no reasons, risks or advice beyond these figures.
 */
export const productMixInstructions = [
  "Interpret the product mix under one limited resource in `context.result` for a management",
  "accountant, in plain text only. Products with a positive margin are ranked by",
  "`contributionPerHour` (contribution per hour of the resource), not by `unitContribution`;",
  "`negativeMargin` is true when `unitContribution` is not positive, zero included, and such a",
  "product is not produced: when its `unitContribution` is 0.00 say producing it would not change",
  "profit, and call a margin negative only when it is below zero. When `totals.nextContributionPerHour` is null",
  "and some product is ranked, every product with a positive margin has its demand met, so the",
  "resource does not constrain the plan and the ranking changes no quantity; say so, and do not",
  "call the resource a constraint. Quote `totals.contribution`, `totals.profit`,",
  "`totals.idleHours` and the products' `quantity`. `totals.nextContributionPerHour` is only a continuous approximation (null",
  "when every product with a positive margin has its demand met); quote `extraHourContribution`",
  "as what one more hour actually adds. Compare with `byUnitContribution`: its `difference` is",
  "this plan's profit less the contrast's and may be negative, because with whole units the",
  "ranking is not always optimal. Fixed costs do not change the ranking. Draw no conclusion the",
  "figures do not show. Amounts are decimal strings.",
].join(" ");

/**
 * FAMA-24 (D993): the registry entry. Nine to sixteen products are `scope_too_large`, checked
 * before the refusal; none is refused as `invalid` (D912).
 */
export const productMixScope = {
  accepts: acceptsProductMix,
  read: readProductMixContext,
  rows: (context: AiInterpretContext) =>
    context.scope === "productMix" ? context.inputs.products.length : 0,
  maxRows: 8,
  refusal: productMixRefusal,
};
