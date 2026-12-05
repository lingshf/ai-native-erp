// INV-09 (design/inventory-design.md §15.2, §15.3, §15.7): the four return writes. Each writes its
// movement and then the layer or consumption rows the plan implies; costs come from the caller.
import { StorageError } from "@erp/core/application/storage";
import { inventoryConsumptionsOfMovement } from "./inventory-reads.ts";
import type { InventoryMovementKind, NewInventoryMovement } from "./inventory-rows.ts";
import { insertInventoryLayer, insertInventoryMovement } from "./inventory-writes.ts";
import type { Connection } from "./types.ts";

type Writer = Pick<Connection, "query">;

function checkedKind(movement: NewInventoryMovement, kind: InventoryMovementKind) {
  if (movement.kind !== kind) throw new StorageError("INVALID_INPUT");
  return movement;
}
function required(sequence: number | null): number {
  if (sequence === null) throw new StorageError("INVALID_INPUT");
  return sequence;
}

/** Adds (or, with negative amounts, takes) quantity and cost to what remains of one layer. */
async function shiftLayerRemaining(
  connection: Writer,
  company: string,
  sequence: number,
  quantityMicros: number,
  costMinor: number,
): Promise<void> {
  const rows = await connection.query(
    "UPDATE inventory_layers SET remaining_quantity_micros=remaining_quantity_micros+?,remaining_cost_minor=remaining_cost_minor+? WHERE company_id=? AND sequence=? RETURNING sequence",
    [quantityMicros, costMinor, company, sequence],
  );
  if (rows.length !== 1) throw new StorageError("NOT_FOUND");
}

/** §15.3: the sales return movement, then its own new layer with everything remaining. */
export async function insertSalesReturn(
  connection: Writer,
  movement: NewInventoryMovement,
  inventoryAccount: string,
): Promise<number> {
  const sequence = await insertInventoryMovement(connection, checkedKind(movement, "sales_return"));
  await insertInventoryLayer(connection, {
    company: movement.company,
    sequence,
    product: movement.product,
    inventoryAccount,
    originalQuantityMicros: movement.quantityMicros,
    originalCostMinor: movement.costMinor,
  });
  return sequence;
}

/** §15.2: the purchase return movement, its consumption of the source layer, then that layer. */
export async function insertPurchaseReturn(
  connection: Writer,
  movement: NewInventoryMovement,
): Promise<number> {
  const layer = required(movement.sourceSequence);
  const sequence = await insertInventoryMovement(
    connection,
    checkedKind(movement, "purchase_return"),
  );
  const consumed = await connection.query(
    "INSERT INTO inventory_consumptions(company_id,movement_sequence,layer_sequence,inventory_account,quantity_micros,cost_minor) SELECT company_id,?,sequence,inventory_account,?,? FROM inventory_layers WHERE company_id=? AND sequence=? RETURNING layer_sequence",
    [sequence, movement.quantityMicros, movement.costMinor, movement.company, layer],
  );
  if (consumed.length !== 1) throw new StorageError("NOT_FOUND");
  await shiftLayerRemaining(
    connection,
    movement.company,
    layer,
    -movement.quantityMicros,
    -movement.costMinor,
  );
  return sequence;
}

/** §15.7: the reversal movement, then the purchase return's consumption back into its layer. */
export async function insertPurchaseReturnReversal(
  connection: Writer,
  reversal: NewInventoryMovement,
): Promise<number> {
  const reversed = required(reversal.reversesSequence);
  const sequence = await insertInventoryMovement(
    connection,
    checkedKind(reversal, "purchase_return_reversal"),
  );
  const [consumption] = await inventoryConsumptionsOfMovement(
    connection,
    reversal.company,
    reversed,
  );
  if (!consumption) throw new StorageError("NOT_FOUND");
  await shiftLayerRemaining(
    connection,
    reversal.company,
    consumption.layerSequence,
    consumption.quantityMicros,
    consumption.costMinor,
  );
  return sequence;
}

/** §15.7: the reversal movement, then the sales return's layer emptied; it must be untouched. */
export async function insertSalesReturnReversal(
  connection: Writer,
  reversal: NewInventoryMovement,
): Promise<number> {
  const reversed = required(reversal.reversesSequence);
  const sequence = await insertInventoryMovement(
    connection,
    checkedKind(reversal, "sales_return_reversal"),
  );
  const emptied = await connection.query(
    "UPDATE inventory_layers SET remaining_quantity_micros=0,remaining_cost_minor=0 WHERE company_id=? AND sequence=? AND remaining_quantity_micros=original_quantity_micros AND remaining_cost_minor=original_cost_minor RETURNING sequence",
    [reversal.company, reversed],
  );
  if (emptied.length !== 1) throw new StorageError("CONFLICT");
  return sequence;
}
