import { tradeDocumentError, type TradeActionCommand } from "@erp/core/domain";
import type { TradeActionContext } from "./trade-action-context.ts";
import { isOriginalMovement } from "./trade-inventory-cancel.ts";
import { INVENTORY_CREDIT_UNSUPPORTED, TradeInventoryError } from "./trade-inventory-errors.ts";
import { inventoryQuantityMicros } from "./trade-inventory-lines.ts";
import type { InventoryMovement } from "./trade-inventory-repository.ts";

type CreditLineCommand = Extract<TradeActionCommand, { kind: "credit" }>["lines"][number];

/** One credited stock line: the receipt or issue it returns and how much of it. */
export interface InventoryReturnSource {
  /** The line's position in the command, for error paths. */
  readonly index: number;
  readonly sourceLineId: string;
  readonly quantityMicros: number;
  readonly movement: InventoryMovement;
}

/**
 * §15.1 D696: a stock line is credited only as a physical return (`movement:"return"`); a price
 * only credit of it stays unsupported, and a line that moved no stock may not carry `movement`.
 * A stock line is recognised by its original movement, which stays valid because a product's
 * stock type is locked. Returns the credited stock lines in command order.
 */
export async function inventoryReturnSources(
  ctx: TradeActionContext,
  invoiceId: string,
  lines: readonly CreditLineCommand[],
): Promise<InventoryReturnSource[]> {
  const movements = await ctx.repo.inventoryMovementsOfDocument(ctx.companyCode, invoiceId);
  const originals = new Map(
    movements.filter(isOriginalMovement).map((movement) => [movement.lineId, movement]),
  );
  return lines.flatMap((line, index) => {
    const movement = originals.get(line.sourceLineId);
    if (movement && line.movement !== "return")
      throw new TradeInventoryError(INVENTORY_CREDIT_UNSUPPORTED, `lines.${index}.sourceLineId`);
    if (!movement && line.movement !== undefined)
      tradeDocumentError(`lines.${index}.movement`, "shape");
    if (!movement) return [];
    const path = `lines.${index}.quantity`;
    const quantityMicros = inventoryQuantityMicros(line.quantity, path);
    return [{ index, sourceLineId: line.sourceLineId, quantityMicros, movement }];
  });
}
