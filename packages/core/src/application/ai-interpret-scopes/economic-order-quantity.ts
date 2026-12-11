import {
  calculateEconomicOrderQuantity,
  type EconomicOrderQuantityClaims,
  type EconomicOrderQuantityContextResult,
  type EconomicOrderQuantityInput,
  economicOrderQuantityContextResult,
  economicOrderQuantityInputClaims,
  economicOrderQuantityInputSchema,
} from "../economic-order-quantity.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-49 `economicOrderQuantity` (D1142 ④): the only keys sent for this scope. The request's
 * input as it passed the strict schema and the whitelisted result the server recomputes from it
 * with the page's own function. The exact facts behind the claims never travel.
 */
export interface EconomicOrderQuantityContext {
  readonly scope: "economicOrderQuantity";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: EconomicOrderQuantityInput;
  readonly result: EconomicOrderQuantityContextResult;
}

/** The input when the shape and every field pass, or undefined. */
function economicOrderQuantityInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "economicOrderQuantity") return undefined;
  const parsed = economicOrderQuantityInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the inputs, every field well-formed and in range. */
export function acceptsEconomicOrderQuantity(input: AiInterpretRequest): boolean {
  return economicOrderQuantityInputOf(input) !== undefined;
}

/** Nothing is read: the context is the request's own numbers and their calculation. */
export async function readEconomicOrderQuantityContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<EconomicOrderQuantityContext> {
  const input = economicOrderQuantityInputOf(request);
  const { result } = input ? calculateEconomicOrderQuantity(input) : { result: undefined };
  if (!input || result?.status !== "ok")
    throw new TypeError("economicOrderQuantity scope expected");
  return {
    scope: "economicOrderQuantity",
    teaching: request.teaching,
    language: request.language,
    input,
    result: economicOrderQuantityContextResult(result),
  };
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `economicOrderQuantityClaimsInstruction` the claims this result allows (rule 23).
 */
export const economicOrderQuantityInstructions = [
  "Interpret MA-20's economic order quantity in `context.result` for a management accountant, in",
  "plain text only. `input.demand` units are used a year; each order costs `input.orderCost`;",
  "holding one unit a year costs `input.holdingCost`. `quantity` is the whole order size with",
  "the least annual ordering plus holding cost; `orders` is demand over it; `orderingCost` and",
  "`holdingCost` are each rounded to the cent, while `total` rounds their exact sum once and",
  "adds `safetyStockCost`, so the parts may differ from it by a cent. `leadDemand` is demand",
  "over `input.workingDays` times `input.leadDays`; `reorderPoint` rounds it up and adds",
  "`input.safetyStock`. `custom` is `input.customQuantity`'s costs and `extra`, what it costs a",
  "year more than `quantity`. Answer in this order: the order quantity and why this whole",
  "number, then the ordering, holding and safety stock costs and the total, then the reorder",
  "point, then the custom quantity's extra cost when there is one. Say only the claims listed",
  "at the end of this instruction about balanced costs, neighbouring quantities, safety stock,",
  "rounding up and the custom quantity. Never say safety stock changes the order quantity, a",
  "bigger order always costs less, the custom quantity costs less than `quantity`, or ordering",
  "always equals holding. Do not discuss discounts, shortages, production runs or posting.",
  "Quantities are whole numbers and amounts are decimal strings.",
].join(" ");

/** The claims this result allows, each from one field of the claims and nothing else. */
export function economicOrderQuantityClaimsInstruction(
  claims: EconomicOrderQuantityClaims,
  result: EconomicOrderQuantityContextResult,
): string {
  const allowed = [
    claims.ordersOne && "The formula gives less than one unit, so one unit is ordered.",
    claims.comparesNeighbours &&
      "Q* is not a whole number; the two neighbouring whole quantities are compared by total cost.",
    claims.tieTakesSmaller && "The two neighbours cost exactly the same; the smaller is taken.",
    claims.costsBalanced && "At `quantity` the ordering cost exactly equals the holding cost.",
    claims.safetyStockAddsCost &&
      `Safety stock adds ${result.safetyStockCost} of holding cost a year but does not change the order quantity.`,
    claims.leadDemandRoundedUp &&
      "The lead-time demand is not a whole number, so the reorder point rounds it up.",
    claims.customCostsMore && `The custom quantity costs ${result.custom?.extra} more a year.`,
    claims.customSameToTheCent &&
      "The custom quantity costs the same a year to the cent, though not exactly.",
  ].filter((claim): claim is string => typeof claim === "string");
  return `Claims allowed for this result: ${allowed.join(" ")}`;
}

/** FAMA-49 (D1142): the registry entry; one row; there is no refusal, only field problems. */
export const economicOrderQuantityScope = {
  accepts: acceptsEconomicOrderQuantity,
  read: readEconomicOrderQuantityContext,
  rows: () => 1,
  maxRows: 1,
  refusal: () => undefined,
  claims: (context: AiInterpretContext) =>
    context.scope === "economicOrderQuantity"
      ? economicOrderQuantityClaimsInstruction(
          economicOrderQuantityInputClaims(context),
          context.result,
        )
      : "",
};
