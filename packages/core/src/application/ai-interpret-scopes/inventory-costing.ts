import {
  calculateInventoryCosting,
  INVENTORY_COSTING_MAX_MOVEMENTS,
  type InventoryCostingClaims,
  type InventoryCostingRank,
  inventoryCostingClaims,
  inventoryCostingInputSchema,
  type InventoryCostingInputs,
  inventoryCostingMethods,
  type InventoryCostingResult,
} from "@erp/core/contracts/inventory-costing";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-20 `inventoryCosting` (D958): the only keys sent for this scope. The request's inputs as
 * they passed the strict schema and the result the server recomputes from them with the page's own
 * function; no company, account, journal or party. A result sent by the page fails the schema.
 */
export interface InventoryCostingContext {
  readonly scope: "inventoryCosting";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly inputs: InventoryCostingInputs;
  readonly result: InventoryCostingResult;
}

/** The well-formed inputs, or undefined; the route has already parsed them the same way (D911). */
function inventoryCostingInputsOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "inventoryCosting") return undefined;
  const parsed = inventoryCostingInputSchema.safeParse(scope.inputs);
  return parsed.success ? parsed.data : undefined;
}

/** Every field is well-formed; the 1..20 row rule and the stock are the calculation's. */
export function acceptsInventoryCosting(input: AiInterpretRequest): boolean {
  return inventoryCostingInputsOf(input) !== undefined;
}

/** Nothing is read: the context is the request's own numbers and their calculation. */
export async function readInventoryCostingContext(
  _repo: unknown,
  input: AiInterpretRequest,
): Promise<InventoryCostingContext> {
  const inputs = inventoryCostingInputsOf(input);
  if (!inputs) throw new TypeError("inventoryCosting scope expected");
  return {
    scope: "inventoryCosting",
    teaching: input.teaching,
    language: input.language,
    inputs,
    result: calculateInventoryCosting(inputs),
  };
}

/** The whole-set problems the model must not be asked about; undefined when there is a result. */
export function inventoryCostingRefusal(context: AiInterpretContext) {
  if (context.scope !== "inventoryCosting" || context.result.status !== "invalid") return undefined;
  return context.result.issues.map(({ row, field, code }) => ({
    path: row === undefined ? [field ?? "movements"] : ["movements", String(row - 1), field ?? ""],
    code,
  }));
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `inventoryCostingClaimsInstruction` the order this result shows (AUDIT-03).
 */
export const inventoryCostingInstructions = [
  "Interpret the inventory costing comparison in `context.result` for an accountant, in plain",
  "text only. Quote the `available` cost and, for `fifo`, `weightedAverage` and `movingAverage`,",
  "the `costOfGoodsSold`, `endingInventory` and `grossProfit`. Call a method's cost of goods sold",
  "the lowest or the highest only as listed at the end of this instruction. Do not infer from",
  "that order whether purchase prices rose or fell: it also depends on the opening stock's unit",
  "cost and when each issue happens. Each unit cost and amount is rounded once from its exact",
  "value, so a shown unit cost times a quantity can differ from the shown cost by an amount that",
  "varies with the quantity; separately, cost of goods sold plus ending inventory can miss the",
  "available cost by 0.01. Amounts are decimal strings.",
].join(" ");

const rankedAs = (claims: InventoryCostingClaims, rank: InventoryCostingRank) =>
  inventoryCostingMethods.filter((method) => claims.pageRanks[method] === rank).join(", ");

/**
 * The order this result allows, from `inventoryCostingClaims(...).pageRanks` and nothing else;
 * AUDIT-10 (D1159, FA8-1): with `noneIssued` the costs are equal because all three are 0.00.
 */
export function inventoryCostingClaimsInstruction(claims: InventoryCostingClaims): string {
  return `Claims allowed for this result: ${orderClaim(claims)}`;
}

function orderClaim(claims: InventoryCostingClaims): string {
  if (claims.noneIssued)
    return "No units are issued this month, so the three costs of goods sold are all 0.00; call none of them the lowest or the highest.";
  const lowest = rankedAs(claims, "lowest");
  return lowest
    ? `The lowest cost of goods sold is ${lowest}; the highest is ${rankedAs(claims, "highest")}.`
    : "The three costs of goods sold are equal; call none of them the lowest or the highest.";
}

/**
 * FAMA-20 (D958): the registry entry. 21 to 40 movements are `scope_too_large`, checked before the
 * refusal; none is `movements_out_of_range` through the refusal (D935 ⑥).
 */
export const inventoryCostingScope = {
  accepts: acceptsInventoryCosting,
  read: readInventoryCostingContext,
  rows: (context: AiInterpretContext) =>
    context.scope === "inventoryCosting" ? context.inputs.movements.length : 0,
  maxRows: INVENTORY_COSTING_MAX_MOVEMENTS,
  refusal: inventoryCostingRefusal,
  claims: (context: AiInterpretContext) =>
    context.scope === "inventoryCosting" && context.result.status !== "invalid"
      ? inventoryCostingClaimsInstruction(inventoryCostingClaims(context.result))
      : "",
};
