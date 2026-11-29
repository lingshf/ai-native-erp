import type {
  TradeCalculation,
  TradeInventoryPlan,
  TradeInventoryReceiptLine,
  TradeInvoiceCommand,
  TradeInvoiceReceipt,
} from "@erp/core/domain";
import type { InvoiceResolvedLine } from "./trade-invoice-calculation.ts";
import { assertInventoryDate } from "./trade-inventory-dates.ts";
import { inventoryQuantityMicros, isStockProduct } from "./trade-inventory-lines.ts";
import type { TradeInventoryRepository } from "./trade-inventory-repository.ts";

/**
 * D648: each stock line of a purchase opens one layer, costed at the amount its journal line
 * debits to the inventory account (net after discount, taxable charge, non-deductible tax).
 */
export async function planInventoryReceipt(
  repo: Pick<TradeInventoryRepository, "inventoryHighWater">,
  command: TradeInvoiceCommand,
  resolved: readonly InvoiceResolvedLine[],
  calculation: TradeCalculation,
): Promise<TradeInventoryPlan> {
  // Sales of stock are rejected by invoiceLineAccount until INV-04 plans their issues.
  if (command.side !== "AP") return { lines: [] };
  const lines = command.lines.flatMap((line, index): TradeInventoryReceiptLine[] => {
    const { product, account } = resolved[index];
    if (!isStockProduct(product)) return [];
    inventoryQuantityMicros(line.quantity, `lines.${index}.quantity`);
    return [
      {
        kind: "receipt",
        lineId: line.lineId,
        lineNo: index + 1,
        product: product.code,
        quantity: line.quantity,
        inventoryAccount: account,
        cost: calculation.lines[index].expense,
      },
    ];
  });
  const products = [...new Set(lines.map((line) => line.product))];
  await assertInventoryDate(repo, command.company, products, command.accountingDate);
  return { lines };
}

/** The receipt's inventory block: present only when the invoice moved stock. */
export const inventoryReceiptField = (
  plan: TradeInventoryPlan,
): Pick<TradeInvoiceReceipt, "inventory"> => (plan.lines.length ? { inventory: plan } : {});

/** D656: written after the invoice, its lines and its journal, which the movements reference. */
export async function writeInventoryReceipt(
  repo: Pick<TradeInventoryRepository, "insertInventoryMovement" | "insertInventoryLayer">,
  posted: {
    readonly company: string;
    readonly documentId: string;
    readonly accountingDate: string;
    readonly journalId: string;
  },
  plan: TradeInventoryPlan,
): Promise<void> {
  for (const line of plan.lines) {
    const { company, documentId, accountingDate, journalId } = posted;
    const quantityMicros = inventoryQuantityMicros(line.quantity, line.lineId);
    const sequence = await repo.insertInventoryMovement({
      company,
      documentId,
      accountingDate,
      journalId,
      kind: "receipt",
      product: line.product,
      lineId: line.lineId,
      quantityMicros,
      costMinor: line.cost,
      reversesSequence: null,
    });
    await repo.insertInventoryLayer({
      company,
      sequence,
      product: line.product,
      inventoryAccount: line.inventoryAccount,
      originalQuantityMicros: quantityMicros,
      originalCostMinor: line.cost,
    });
  }
}
