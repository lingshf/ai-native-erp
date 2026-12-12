import {
  calculateSalesMix,
  type SalesMixContextResult,
  type SalesMixInput,
  salesMixClaimFigures,
  salesMixClaimText,
  salesMixContextResult,
  salesMixInputSchema,
} from "../sales-mix.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-53 `salesMix` (D1174 ④): the only keys sent for this scope. The request's input as it
 * passed the strict schema and the whitelisted result the server recomputes from it with the
 * page's own function, its `claims` included. No unrounded figure travels.
 */
export interface SalesMixContext {
  readonly scope: "salesMix";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: SalesMixInput;
  readonly result: SalesMixContextResult;
}

/** The input when it passes the strict schema (field rules included), or undefined. */
function salesMixInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "salesMix") return undefined;
  const parsed = salesMixInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly `products` (2–6), `fixedCosts` and `targetProfit`, every field valid; only validates. */
export function acceptsSalesMix(request: AiInterpretRequest): boolean {
  return salesMixInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1174). */
export async function readSalesMixContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<SalesMixContext> {
  const input = salesMixInputOf(request);
  const calculated = input ? calculateSalesMix(input) : undefined;
  if (!input || calculated?.status !== "calculated") throw new TypeError("salesMix scope expected");
  return {
    scope: "salesMix",
    teaching: request.teaching,
    language: request.language,
    input,
    result: salesMixContextResult(calculated),
  };
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `salesMixClaimsInstruction` the claims this result allows (rules 23 and 27).
 */
export const salesMixInstructions = [
  "Interpret MA-22's multi-product cost-volume-profit analysis in `context.result` for an",
  "accountant, in plain text only. Each of `input.products` (numbered from 1) has a unit price p,",
  "a unit variable cost v and `mix`, its units in one mix unit; `input.fixedCosts` F is shared and",
  "`input.targetProfit` T is null when none is entered. `margins` are each p − v,",
  "`compositeMargin` W = Σ mix·(p − v), `compositePrice` S = Σ mix·p and `ratio` W / S as a",
  "percentage. `breakEven` and `target` give the mix units F / W and (F + T) / W, each product's",
  "units and the revenue, each rounded once from exact values; both are null when W ≤ 0.",
  "Answer in this order: each product's unit contribution, then W and the ratio, then break-even",
  "(mix units, each product's units, revenue), then the target (mix units and revenue only), then",
  "that break-even depends on the mix. Say only the claims listed at the end of this instruction",
  "about break-even, the products' contributions, the ratio and the target. Never say each product",
  "breaks even on its own, break-even is negative or infinite, the product with the highest ratio",
  "should be sold more, a product should be dropped, break-even revenue is the shown units times",
  "the prices, or units should be rounded down. Do not discuss posting. Amounts are decimal strings.",
].join(" ");

/** The claims this result allows: the claim words for `result.claims`, in the answer's order. */
export function salesMixClaimsInstruction(
  context: Pick<SalesMixContext, "input" | "result">,
): string {
  const text = salesMixClaimText(
    "en",
    context.result.claims,
    salesMixClaimFigures(context, (amount) => amount),
  );
  const allowed = [text.margins, text.ratio, text.breakEven, text.target].filter(Boolean);
  return `Claims allowed for this result: ${allowed.join(" ")}`;
}

/** FAMA-53 (D1174): the registry entry; one row; there is no refusal, only field problems. */
export const salesMixScope = {
  accepts: acceptsSalesMix,
  read: readSalesMixContext,
  rows: () => 1,
  maxRows: 1,
  refusal: () => undefined,
  claims: (context: AiInterpretContext) =>
    context.scope === "salesMix" ? salesMixClaimsInstruction(context) : "",
};
