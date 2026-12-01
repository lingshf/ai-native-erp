// INV-17a (D808): the inventory rows an approval or a cancellation writes after its event
// (INV-17 decision 4, §16.8). Relative imports only.
import type { CountPosting } from "./inventory-count-journal.ts";
import type { InventoryCountRecord, InventoryCountScope } from "./inventory-count-repository.ts";
import type { InventoryLayerRemaining, InventoryMovement } from "./trade-inventory-repository.ts";

/** The count, date and journal every movement of one action carries. */
export interface MovementRef {
  readonly count: InventoryCountRecord;
  readonly accountingDate: string;
  /** D809: null when every movement of the count costs nothing. */
  readonly journalId: string | null;
}
const countMovement = (ref: MovementRef, countLineNo: number | null, product: string) => ({
  company: ref.count.company,
  product,
  accountingDate: ref.accountingDate,
  documentId: null,
  lineId: null,
  journalId: ref.journalId,
  creditId: null,
  sourceSequence: null,
  countId: ref.count.countId,
  countLineNo,
});

/** INV-17 decision 4, after the approved event: movements, then layers, then consumptions. */
export async function writeCountPostings(
  repo: InventoryCountScope,
  ref: MovementRef,
  postings: readonly CountPosting[],
) {
  const company = ref.count.company;
  const sequences: number[] = [];
  for (const { kind, lineNo, product, quantityMicros, costMinor } of postings)
    sequences.push(
      await repo.insertInventoryMovement({
        ...countMovement(ref, lineNo, product),
        kind: kind === "surplus" ? "count_surplus" : "count_shortage",
        quantityMicros,
        costMinor,
        reversesSequence: null,
      }),
    );
  for (const [index, posting] of postings.entries()) {
    if (posting.kind === "shortage")
      for (const layer of posting.layers) await repo.updateInventoryLayerRemaining(layer);
    else
      await repo.insertInventoryLayer({
        company,
        sequence: sequences[index],
        product: posting.product,
        inventoryAccount: posting.inventoryAccount,
        originalQuantityMicros: posting.quantityMicros,
        originalCostMinor: posting.costMinor,
      });
  }
  for (const [index, posting] of postings.entries())
    for (const taken of posting.kind === "shortage" ? posting.consumptions : [])
      await repo.insertInventoryConsumption({
        company,
        movementSequence: sequences[index],
        ...taken,
      });
}

/** §16.8, after the cancelled event: each count movement reversed, then its layers restored. */
export async function writeCountReversals(
  repo: InventoryCountScope,
  ref: MovementRef,
  movements: readonly InventoryMovement[],
  layers: readonly InventoryLayerRemaining[],
) {
  for (const movement of movements)
    await repo.insertInventoryMovement({
      ...countMovement(ref, movement.countLineNo, movement.product),
      kind:
        movement.kind === "count_surplus" ? "count_surplus_reversal" : "count_shortage_reversal",
      quantityMicros: movement.quantityMicros,
      costMinor: movement.costMinor,
      reversesSequence: movement.sequence,
    });
  for (const layer of layers) await repo.updateInventoryLayerRemaining(layer);
}
