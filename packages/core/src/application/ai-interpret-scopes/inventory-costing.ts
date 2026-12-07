import {
  calculateInventoryCosting,
  INVENTORY_COSTING_MAX_MOVEMENTS,
  inventoryCostingInputSchema,
  type InventoryCostingInputs,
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

/** What the model is told about this scope; ai-interpret.ts adds the shared rules. */
export const inventoryCostingInstructions = [
  "Interpret the inventory costing comparison in `context.result` for an accountant, in plain",
  "text only. Quote the `available` cost and, for `fifo`, `weightedAverage` and `movingAverage`,",
  "the `costOfGoodsSold`, `endingInventory` and `grossProfit`. Say which method gives the lowest",
  "and the highest cost of goods sold as the result shows. Do not infer from that order whether",
  "purchase prices rose or fell: it also depends on the opening stock's unit cost and when each",
  "issue happens. Each unit cost and amount is rounded once from its exact value, so a shown",
  "unit cost times a quantity can differ from the shown cost by an amount that varies with the",
  "quantity; separately, cost of goods sold plus ending inventory can miss the available cost",
  "by 0.01. Amounts are decimal strings.",
].join(" ");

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
};
