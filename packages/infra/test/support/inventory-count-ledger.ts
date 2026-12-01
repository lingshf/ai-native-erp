// INV-14: count rows written through the count store on a posted stock ledger (see
// inventory-return-fixture.ts), for the storage tests.
import {
  type InventoryCountEventKind,
  type InventoryCountLine,
  inventoryCountStore,
} from "../../src/storage/inventory-counts.ts";
import type { InventoryMovement, NewInventoryMovement } from "../../src/storage/inventory-rows.ts";
import {
  insertInventoryConsumption,
  insertInventoryLayer,
  insertInventoryMovement,
} from "../../src/storage/inventory-writes.ts";
import type { Connection } from "../../src/storage/types.ts";
import { countDate, countRecordedAt } from "./inventory-count-fixture.ts";
import { INVENTORY_ACCOUNT } from "./inventory-ledger.ts";
import { company, firstMovement, stockInvoices } from "./inventory-return-fixture.ts";
export const units = (count: number) => count * 1_000_000;
export const lineOf = (lineNo: number, product: string, book: number, counted: number) =>
  ({
    lineNo,
    product,
    bookQuantityMicros: units(book),
    countedQuantityMicros: units(counted),
    surplusCostMinor: null,
  }) satisfies InventoryCountLine;
/** Count `countId` numbered `number` with `lines`, as submitted. */
export async function submit(
  db: Connection,
  countId: string,
  number: string,
  lines = [lineOf(1, "BOLT", 6, 5)],
) {
  await inventoryCountStore(db).insertCount(
    {
      company,
      countId,
      number,
      countDate,
      note: "",
      commandHash: "a".repeat(64),
      recordedAt: countRecordedAt,
    },
    lines,
  );
}
export async function decide(
  db: Connection,
  countId: string,
  kind: InventoryCountEventKind,
  journalId: string | null = null,
) {
  const rejected = kind === "rejected";
  await inventoryCountStore(db).insertCountEvent({
    company,
    countId,
    kind,
    accountingDate: rejected ? null : countDate,
    journalId,
    reason: rejected ? "recount" : null,
    receiptKey: `${countId}-${kind}`,
    recordedAt: countRecordedAt,
  });
}
/** A count movement of line `lineNo` under the receipt's journal; returns it as written. */
export async function countMovement(
  db: Connection,
  receipt: InventoryMovement,
  changes: Pick<NewInventoryMovement, "kind" | "product" | "costMinor"> &
    Partial<NewInventoryMovement>,
) {
  const movement: NewInventoryMovement = {
    company,
    accountingDate: countDate,
    documentId: null,
    lineId: null,
    quantityMicros: units(1),
    journalId: receipt.journalId,
    reversesSequence: null,
    creditId: null,
    sourceSequence: null,
    countId: "count-1",
    countLineNo: 1,
    ...changes,
  };
  return {
    ...movement,
    sequence: await insertInventoryMovement(db, movement),
  } as InventoryMovement;
}
const reversalKind = {
  count_surplus: "count_surplus_reversal",
  count_shortage: "count_shortage_reversal",
} as const;
export const reverse = (db: Connection, receipt: InventoryMovement, of: InventoryMovement) =>
  countMovement(db, receipt, {
    ...of,
    kind: reversalKind[of.kind as keyof typeof reversalKind],
    reversesSequence: of.sequence,
  });
/** Approved count-1: BOLT short 1 (cost 200, from the receipt layer), NUT surplus 1 (cost 300). */
export async function postedCount(db: Connection) {
  const receipt = await firstMovement(db, "receipt", stockInvoices.purchase);
  await submit(db, "count-1", "SC-000001", [lineOf(1, "BOLT", 6, 5), lineOf(2, "NUT", 0, 1)]);
  await decide(db, "count-1", "approved", receipt.journalId);
  const shortage = await countMovement(db, receipt, {
    kind: "count_shortage",
    product: "BOLT",
    costMinor: 200,
  });
  await insertInventoryConsumption(db, {
    company,
    movementSequence: shortage.sequence,
    layerSequence: receipt.sequence,
    inventoryAccount: INVENTORY_ACCOUNT,
    quantityMicros: units(1),
    costMinor: 200,
  });
  const surplus = await countMovement(db, receipt, {
    kind: "count_surplus",
    product: "NUT",
    costMinor: 300,
    countLineNo: 2,
  });
  await insertInventoryLayer(db, {
    company,
    sequence: surplus.sequence,
    product: "NUT",
    inventoryAccount: INVENTORY_ACCOUNT,
    originalQuantityMicros: units(1),
    originalCostMinor: 300,
  });
  return { receipt, shortage, surplus };
}
export async function cancelCount(
  db: Connection,
  counted: Awaited<ReturnType<typeof postedCount>>,
) {
  await decide(db, "count-1", "cancelled", counted.receipt.journalId);
  for (const of of [counted.shortage, counted.surplus]) await reverse(db, counted.receipt, of);
}
