import { tradeDocumentError } from "@erp/core/domain";
import { type FifoLayer, restore, reverseReceipt } from "../domain/inventory-fifo.ts";
import type { TradeActionContext } from "./trade-action-context.ts";
import { assertInventoryDate } from "./trade-inventory-dates.ts";
import { INVENTORY_CANCEL_ORDER, TradeInventoryError } from "./trade-inventory-errors.ts";
import { distinct } from "./trade-inventory-lines.ts";
import type {
  InventoryGroupRef,
  InventoryLayerRemaining,
  InventoryMovement,
  TradeInventoryRepository,
} from "./trade-inventory-repository.ts";

/** How many later invoices a refused cancellation names (R6). */
export const INVENTORY_LATER_DOCUMENTS_SHOWN = 10;

/** The movement kind that reverses each kind an invoice writes. */
const reversalKinds = { receipt: "receipt_reversal", issue: "issue_reversal" } as const;
type ReversibleMovement = InventoryMovement & { readonly kind: keyof typeof reversalKinds };

/** §15.7: an invoice's own receipts and issues; its credits' returns share its document id. */
export const isOriginalMovement = (movement: InventoryMovement): movement is ReversibleMovement =>
  movement.creditId === null && Object.hasOwn(reversalKinds, movement.kind);

/** The invoice's movements to reverse and every layer they touched, as it will be (R8). */
export interface InventoryCancelPlan {
  readonly kind: "cancel";
  readonly accountingDate: string;
  readonly movements: readonly ReversibleMovement[];
  readonly layers: readonly InventoryLayerRemaining[];
}

/**
 * R2/R4/R6/R8 on top of the existing cancel gates: the cancellation date keeps every product's
 * date chain, the invoice is the last valid group of each product, a purchase's layers are
 * untouched and a sale's consumptions go back to their layers. Null for invoices without stock.
 */
export async function planInventoryCancel(
  ctx: TradeActionContext,
  documentId: string,
): Promise<InventoryCancelPlan | null> {
  const { repo, companyCode: company, day } = ctx;
  const all = await repo.inventoryMovementsOfDocument(company, documentId);
  const movements = all.filter(isOriginalMovement);
  if (!movements.length) return null;
  const products = distinct(movements.map((movement) => movement.product));
  await assertInventoryDate(repo, company, products, day);
  await assertLastGroup(repo, products, movements[0], { kind: "document", id: documentId });
  const layers = await reversedLayers(repo, company, movements);
  ctx.dependencies.push({ movements, layers });
  return { kind: "cancel", accountingDate: day, movements, layers };
}

/** R5/R6 (§15.7): no other invoice or credit moved the products after the group's first move. */
export async function assertLastGroup(
  repo: Pick<TradeInventoryRepository, "inventoryLaterDocuments">,
  products: readonly string[],
  first: InventoryMovement,
  self: InventoryGroupRef,
): Promise<void> {
  const later = await repo.inventoryLaterDocuments({
    company: first.company,
    products,
    afterSequence: first.sequence,
    fromDate: first.accountingDate,
    self,
    limit: INVENTORY_LATER_DOCUMENTS_SHOWN,
  });
  if (later.documents.length || later.credits.length)
    throw new TradeInventoryError(INVENTORY_CANCEL_ORDER, "itemId", {
      laterDocuments: later.documents.join(","),
      // Only when present, so a rejection without later credits keeps its INV-03 params.
      ...(later.credits.length ? { laterCredits: later.credits.join(",") } : {}),
    });
}

/** R8: a sale's consumptions are restored, then a purchase's untouched layers are emptied. */
async function reversedLayers(
  repo: TradeInventoryRepository,
  company: string,
  movements: readonly ReversibleMovement[],
): Promise<InventoryLayerRemaining[]> {
  const issues = movements.filter((movement) => movement.kind === "issue");
  const consumptions = await repo.inventoryConsumptions(
    company,
    issues.map((issue) => issue.sequence),
  );
  const receipts = movements.filter((movement) => movement.kind === "receipt");
  const sequences = distinct([
    ...consumptions.map((consumption) => consumption.layerSequence),
    ...receipts.map((receipt) => receipt.sequence),
  ]);
  const before = await repo.inventoryLayers(company, sequences);
  if (before.length !== sequences.length) tradeDocumentError("reference", "reference");
  const after = receipts.reduce<FifoLayer[]>(
    (layers, receipt) => reverseReceipt(layers, receipt.sequence).layers,
    restore(before, consumptions),
  );
  return after.map((layer) => ({
    company,
    sequence: layer.sequence,
    remainingQuantityMicros: layer.remainingQuantityMicros,
    remainingCostMinor: layer.remainingCostMinor,
  }));
}

/** D656: written after the reversing journal and the cancel action, never before. */
export async function writeInventoryCancel(
  repo: Pick<TradeInventoryRepository, "insertInventoryMovement" | "updateInventoryLayerRemaining">,
  plan: InventoryCancelPlan,
  journalId: string,
): Promise<void> {
  for (const movement of plan.movements)
    await repo.insertInventoryMovement({
      company: movement.company,
      kind: reversalKinds[movement.kind],
      product: movement.product,
      accountingDate: plan.accountingDate,
      documentId: movement.documentId,
      lineId: movement.lineId,
      quantityMicros: movement.quantityMicros,
      costMinor: movement.costMinor,
      journalId,
      reversesSequence: movement.sequence,
      creditId: null,
      sourceSequence: null,
      countId: null,
      countLineNo: null,
    });
  for (const layer of plan.layers) await repo.updateInventoryLayerRemaining(layer);
}
