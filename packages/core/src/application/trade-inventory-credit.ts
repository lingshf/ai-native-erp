import type { TradeActionContext } from "./trade-action-context.ts";
import { INVENTORY_CREDIT_UNSUPPORTED, TradeInventoryError } from "./trade-inventory-errors.ts";

/**
 * §5: INV-A does not credit stock lines (returns are INV-B). A line that moved stock is
 * recognised by its stored movement, which stays valid because a product's stock type is locked.
 */
export async function assertNoInventoryCredit(
  ctx: TradeActionContext,
  invoiceId: string,
  sourceLineIds: readonly string[],
): Promise<void> {
  const movements = await ctx.repo.inventoryMovementsOfDocument(ctx.companyCode, invoiceId);
  const stockLines = new Set(movements.map((movement) => movement.lineId));
  const index = sourceLineIds.findIndex((lineId) => stockLines.has(lineId));
  if (index >= 0)
    throw new TradeInventoryError(INVENTORY_CREDIT_UNSUPPORTED, `lines.${index}.sourceLineId`);
}
