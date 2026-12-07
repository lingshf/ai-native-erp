import {
  calculateInventoryWriteDown,
  inventoryWriteDownInputSchema,
  type InventoryWriteDownInputs,
  type InventoryWriteDownResult,
} from "@erp/core/contracts/inventory-write-down";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-22 `inventoryWriteDown` (D979): the only keys sent for this scope. The request's items as
 * they passed the strict schema, and the result the server recomputes from them with the page's own
 * function; no company, account, journal or stock ledger. A result sent by the page fails the schema.
 */
export interface InventoryWriteDownContext {
  readonly scope: "inventoryWriteDown";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly inputs: InventoryWriteDownInputs;
  readonly result: InventoryWriteDownResult;
}

/** The well-formed inputs, or undefined; the route has already parsed them the same way (D911). */
function inventoryWriteDownInputsOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "inventoryWriteDown") return undefined;
  const parsed = inventoryWriteDownInputSchema.safeParse(scope.inputs);
  return parsed.success ? parsed.data : undefined;
}

/** Every field is well-formed; the row rule and the 1..8 item count are the calculation's. */
export function acceptsInventoryWriteDown(input: AiInterpretRequest): boolean {
  return inventoryWriteDownInputsOf(input) !== undefined;
}

/** Nothing is read: the context is the request's own numbers and their calculation. */
export async function readInventoryWriteDownContext(
  _repo: unknown,
  input: AiInterpretRequest,
): Promise<InventoryWriteDownContext> {
  const inputs = inventoryWriteDownInputsOf(input);
  if (!inputs) throw new TypeError("inventoryWriteDown scope expected");
  return {
    scope: "inventoryWriteDown",
    teaching: input.teaching,
    language: input.language,
    inputs,
    result: calculateInventoryWriteDown(inputs),
  };
}

/** The row and count problems the model must not be asked about; undefined when there is a result. */
export function inventoryWriteDownRefusal(context: AiInterpretContext) {
  if (context.scope !== "inventoryWriteDown" || context.result.status !== "invalid")
    return undefined;
  return context.result.issues.map(({ row, field, code }) => ({
    path: row === undefined ? ["items"] : ["items", String(row - 1), field ?? ""],
    code,
  }));
}

/**
 * What the model is told about this scope; ai-interpret.ts adds the shared rules. It states only
 * what the calculation shows (D979).
 */
export const inventoryWriteDownInstructions = [
  "Interpret the inventory write-down in `context.result` for an accountant, in plain text only.",
  "Each item is measured at the lower of cost and net realizable value on its own: quote the",
  "items' `requiredAllowance` and `adjustment` (a provision, which may exceed the existing",
  "allowance, or a reversal, which never exceeds it) and the totals' `requiredAllowance`,",
  "`adjustment` and `netRealizableValue`. `aggregateShortfall` compares the totals only as a",
  "contrast: items may not be offset, so when it is 0.00 but the required allowance is not, say",
  "that the item-by-item comparison still needs the allowance. An item with `nrvBelowZero` is",
  "written down to zero, never below. Draw no conclusion the figures do not show. Amounts are",
  "decimal strings.",
].join(" ");

/**
 * FAMA-22 (D979): the registry entry. Nine to sixteen items are `scope_too_large`, checked before
 * the refusal; none, or an allowance above cost, is refused as `invalid` (D912).
 */
export const inventoryWriteDownScope = {
  accepts: acceptsInventoryWriteDown,
  read: readInventoryWriteDownContext,
  rows: (context: AiInterpretContext) =>
    context.scope === "inventoryWriteDown" ? context.inputs.items.length : 0,
  maxRows: 8,
  refusal: inventoryWriteDownRefusal,
};
