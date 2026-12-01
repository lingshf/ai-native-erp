// D656: writes a trade action's inventory plan (invoice cancel, returns, return reversals).
import { writeInventoryCancel } from "./trade-inventory-cancel.ts";
import type {
  InventoryMovement,
  NewInventoryMovement,
  TradeInventoryRepository,
} from "./trade-inventory-repository.ts";
import type {
  InventoryReturnCancelPlan,
  InventoryReturnPlan,
  TradeInventoryActionPlan,
} from "./trade-inventory-return.ts";

type InventoryWriter = Pick<
  TradeInventoryRepository,
  | "insertInventoryMovement"
  | "updateInventoryLayerRemaining"
  | "insertPurchaseReturn"
  | "insertSalesReturn"
  | "insertPurchaseReturnReversal"
  | "insertSalesReturnReversal"
>;

/** D656: writes an action's inventory plan after its journal, items and action rows. */
export async function writeTradeInventory(
  repo: InventoryWriter,
  plan: TradeInventoryActionPlan,
  journalId: string,
): Promise<void> {
  if (plan.kind === "cancel") return writeInventoryCancel(repo, plan, journalId);
  if (plan.kind === "return") return writeReturns(repo, plan, journalId);
  return writeReturnReversals(repo, plan, journalId);
}

async function writeReturns(repo: InventoryWriter, plan: InventoryReturnPlan, journalId: string) {
  for (const entry of plan.entries) {
    const movement: NewInventoryMovement = {
      ...movementOf(entry.source, plan.accountingDate, journalId),
      kind: entry.kind,
      quantityMicros: entry.quantityMicros,
      costMinor: entry.costMinor,
      creditId: plan.creditId,
      sourceSequence: entry.source.sequence,
    };
    if (entry.kind === "purchase_return") await repo.insertPurchaseReturn(movement);
    else await repo.insertSalesReturn(movement, entry.inventoryAccount);
  }
}

async function writeReturnReversals(
  repo: InventoryWriter,
  plan: InventoryReturnCancelPlan,
  journalId: string,
) {
  for (const returned of plan.movements) {
    const reversal: NewInventoryMovement = {
      ...movementOf(returned, plan.accountingDate, journalId),
      kind: `${returned.kind as "purchase_return" | "sales_return"}_reversal`,
      reversesSequence: returned.sequence,
    };
    if (reversal.kind === "purchase_return_reversal")
      await repo.insertPurchaseReturnReversal(reversal);
    else await repo.insertSalesReturnReversal(reversal);
  }
}

/** The fields a return or reversal copies from the movement it starts from. */
function movementOf(
  from: InventoryMovement,
  accountingDate: string,
  journalId: string,
): NewInventoryMovement {
  const { sequence: _, ...fields } = from;
  return { ...fields, accountingDate, journalId, reversesSequence: null, sourceSequence: null };
}
