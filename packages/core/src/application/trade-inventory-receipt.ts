import type {
  TradeInventoryPlan,
  TradeInventoryReceiptLine,
  TradeInvoiceCommand,
} from "@erp/core/domain";
import type { InvoiceResolvedLine } from "./trade-invoice-calculation.ts";
import { assertInventoryDate } from "./trade-inventory-dates.ts";
import {
  distinct,
  inventoryQuantityMicros,
  type PostedInvoice,
  stockLines,
} from "./trade-inventory-lines.ts";
import type { TradeInventoryRepository } from "./trade-inventory-repository.ts";

/**
 * D648: each stock line of a purchase opens one layer, costed at the amount its journal line
 * debits to the inventory account (net after discount, taxable charge, non-deductible tax), in
 * the accounting currency (FX-05, D742).
 */
export async function planInventoryReceipt(
  repo: Pick<TradeInventoryRepository, "inventoryHighWater">,
  command: TradeInvoiceCommand,
  resolved: readonly InvoiceResolvedLine[],
  posted: readonly { readonly expense: number }[],
): Promise<TradeInventoryPlan> {
  const lines = stockLines(command, resolved).map(
    ({ index, line, product }): TradeInventoryReceiptLine => ({
      kind: "receipt",
      lineId: line.lineId,
      lineNo: index + 1,
      product: product.code,
      quantity: line.quantity,
      inventoryAccount: resolved[index].account,
      cost: posted[index].expense,
    }),
  );
  const products = distinct(lines.map((line) => line.product));
  await assertInventoryDate(repo, command.company, products, command.accountingDate);
  return { lines };
}

/** D656: one receipt movement, then the layer it opens. */
export async function writeReceiptLine(
  repo: Pick<TradeInventoryRepository, "insertInventoryMovement" | "insertInventoryLayer">,
  posted: PostedInvoice,
  line: TradeInventoryReceiptLine,
): Promise<void> {
  const quantityMicros = inventoryQuantityMicros(line.quantity, line.lineId);
  const sequence = await repo.insertInventoryMovement({
    ...posted,
    kind: "receipt",
    product: line.product,
    lineId: line.lineId,
    quantityMicros,
    costMinor: line.cost,
    reversesSequence: null,
    creditId: null,
    sourceSequence: null,
    countId: null,
    countLineNo: null,
  });
  await repo.insertInventoryLayer({
    company: posted.company,
    sequence,
    product: line.product,
    inventoryAccount: line.inventoryAccount,
    originalQuantityMicros: quantityMicros,
    originalCostMinor: line.cost,
  });
}
