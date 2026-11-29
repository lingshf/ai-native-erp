import { tradeDocumentError } from "@erp/core/domain";
import { reverseReceipt } from "../domain/inventory-fifo.ts";
import { required, type TradeActionContext } from "./trade-action-context.ts";
import { assertInventoryDate } from "./trade-inventory-dates.ts";
import { INVENTORY_CANCEL_ORDER, TradeInventoryError } from "./trade-inventory-errors.ts";
import type {
  InventoryLayerRemaining,
  InventoryMovement,
  TradeInventoryRepository,
} from "./trade-inventory-repository.ts";

/** How many later invoices a refused cancellation names (R6). */
export const INVENTORY_LATER_DOCUMENTS_SHOWN = 10;

/** One receipt of the cancelled purchase and its layer once emptied (R8). */
interface ReceiptReversal {
  readonly receipt: InventoryMovement;
  readonly layer: InventoryLayerRemaining;
}
export interface InventoryCancelPlan {
  readonly accountingDate: string;
  readonly reversals: readonly ReceiptReversal[];
}

/**
 * R2/R4/R6/R8 on top of the existing cancel gates: the cancellation date keeps every product's
 * date chain, the invoice is the last valid group of each product, and its layers are untouched.
 * Returns null for invoices that moved no stock.
 */
export async function planInventoryCancel(
  ctx: TradeActionContext,
  documentId: string,
): Promise<InventoryCancelPlan | null> {
  const { repo, companyCode: company, day } = ctx;
  const receipts = await repo.inventoryMovementsOfDocument(company, documentId);
  if (!receipts.length) return null;
  // INV-03 writes receipts only; sales issues are cancelled from INV-04 on.
  if (receipts.some((movement) => movement.kind !== "receipt"))
    tradeDocumentError("itemId", "reference");
  const products = [...new Set(receipts.map((movement) => movement.product))];
  await assertInventoryDate(repo, company, products, day);
  await assertLastGroup(repo, company, products, receipts[0]);
  const reversals = await Promise.all(receipts.map((receipt) => emptiedLayer(repo, receipt)));
  ctx.dependencies.push(reversals);
  return { accountingDate: day, reversals };
}

async function assertLastGroup(
  repo: TradeInventoryRepository,
  company: string,
  products: readonly string[],
  first: InventoryMovement,
): Promise<void> {
  const later = await repo.inventoryLaterDocuments({
    company,
    products,
    afterSequence: first.sequence,
    fromDate: first.accountingDate,
    documentId: first.documentId,
    limit: INVENTORY_LATER_DOCUMENTS_SHOWN,
  });
  if (later.length)
    throw new TradeInventoryError(INVENTORY_CANCEL_ORDER, "itemId", {
      laterDocuments: later.join(","),
    });
}

async function emptiedLayer(
  repo: TradeInventoryRepository,
  receipt: InventoryMovement,
): Promise<ReceiptReversal> {
  const layer = required(await repo.inventoryLayer(receipt.company, receipt.sequence));
  // R8: R6 implies the layer is untouched; reverseReceipt still asserts remaining = original.
  const [emptied] = reverseReceipt([layer], layer.sequence).layers;
  return {
    receipt,
    layer: {
      company: layer.company,
      sequence: layer.sequence,
      remainingQuantityMicros: emptied.remainingQuantityMicros,
      remainingCostMinor: emptied.remainingCostMinor,
    },
  };
}

/** D656: written after the reversing journal and the cancel action, never before. */
export async function writeInventoryCancel(
  repo: Pick<TradeInventoryRepository, "insertInventoryMovement" | "updateInventoryLayerRemaining">,
  plan: InventoryCancelPlan,
  journalId: string,
): Promise<void> {
  for (const { receipt, layer } of plan.reversals) {
    await repo.insertInventoryMovement({
      company: receipt.company,
      kind: "receipt_reversal",
      product: receipt.product,
      accountingDate: plan.accountingDate,
      documentId: receipt.documentId,
      lineId: receipt.lineId,
      quantityMicros: receipt.quantityMicros,
      costMinor: receipt.costMinor,
      journalId,
      reversesSequence: receipt.sequence,
    });
    await repo.updateInventoryLayerRemaining(layer);
  }
}
