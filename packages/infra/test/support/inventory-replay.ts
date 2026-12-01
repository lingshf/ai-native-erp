// Replays one product's stored inventory movements with the pure FIFO and return functions
// (INV-04 AC-10, INV-11 AC-4): every movement kind is re-derived from the movements before it,
// each derived cost and consumption must equal what was stored, and the rebuilt layers are
// returned for comparison with the stored ones.
import { expect } from "vitest";
import {
  consume,
  type FifoConsumption,
  type FifoLayer,
  receive,
  restore,
  reverseReceipt,
} from "../../../core/src/domain/inventory-fifo.ts";
import { purchaseReturnCost, salesReturnPlan } from "../../../core/src/domain/inventory-returns.ts";
import { withReadonly } from "./trade-ledger.ts";

export interface StoredMovement {
  readonly sequence: number;
  readonly kind: string;
  readonly accounting_date: string;
  readonly quantity_micros: number;
  readonly cost_minor: number;
  readonly reverses_sequence: number | null;
  readonly source_sequence: number | null;
  readonly credit_id: string | null;
}
interface StoredConsumption extends FifoConsumption {
  readonly movementSequence: number;
}
/** One product's movements, layers and consumptions as stored, each by sequence. */
export interface StoredLedger {
  readonly movements: readonly StoredMovement[];
  readonly layers: readonly FifoLayer[];
  readonly consumptions: readonly StoredConsumption[];
}

export function readStoredLedger(filename: string, product: string): Promise<StoredLedger> {
  return withReadonly(filename, (raw) => ({
    movements: raw
      .prepare(
        "SELECT sequence,kind,accounting_date,quantity_micros,cost_minor,reverses_sequence,source_sequence,credit_id FROM inventory_movements WHERE product_id=? ORDER BY sequence",
      )
      .all(product) as StoredMovement[],
    layers: raw
      .prepare(
        "SELECT sequence,inventory_account AS inventoryAccount,original_quantity_micros AS originalQuantityMicros,original_cost_minor AS originalCostMinor,remaining_quantity_micros AS remainingQuantityMicros,remaining_cost_minor AS remainingCostMinor FROM inventory_layers WHERE product_id=? ORDER BY sequence",
      )
      .all(product) as FifoLayer[],
    consumptions: raw
      .prepare(
        "SELECT c.movement_sequence AS movementSequence,c.layer_sequence AS layerSequence,c.inventory_account AS inventoryAccount,c.quantity_micros AS quantityMicros,c.cost_minor AS costMinor FROM inventory_consumptions c JOIN inventory_movements m ON m.company_id=c.company_id AND m.sequence=c.movement_sequence WHERE m.product_id=? ORDER BY c.movement_sequence,c.layer_sequence",
      )
      .all(product) as StoredConsumption[],
  }));
}

/** Rebuilds the layers from the movements dated on or before `cutoff` (all when omitted). */
export function replayLayers(stored: StoredLedger, cutoff = "9999-12-31"): FifoLayer[] {
  const replay = new Replay(stored);
  for (const movement of stored.movements)
    if (movement.accounting_date <= cutoff) replay.apply(movement);
  return replay.layers;
}

/** On-hand quantity and value of a set of layers, as InventoryService.balance reports them. */
export const onHandOf = (layers: readonly FifoLayer[]) => ({
  quantityMicros: layers.reduce((sum, layer) => sum + layer.remainingQuantityMicros, 0),
  valueMinor: layers.reduce((sum, layer) => sum + layer.remainingCostMinor, 0),
});

class Replay {
  layers: FifoLayer[] = [];
  /** Per source issue: the quantity its unreversed sales returns took back so far. */
  private readonly returned = new Map<number, number>();
  /** The sales return movements already checked as part of their credit's plan. */
  private readonly planned = new Set<number>();
  private readonly stored: StoredLedger;
  private readonly accounts: ReadonlyMap<number, string>;
  private readonly movements: ReadonlyMap<number, StoredMovement>;

  constructor(stored: StoredLedger) {
    this.stored = stored;
    this.accounts = new Map(stored.layers.map((layer) => [layer.sequence, layer.inventoryAccount]));
    this.movements = new Map(stored.movements.map((movement) => [movement.sequence, movement]));
  }

  apply(movement: StoredMovement): void {
    const { sequence, kind, reverses_sequence: reverses } = movement;
    if (kind === "receipt" || kind === "sales_return") {
      if (kind === "sales_return") this.checkSalesReturn(movement);
      this.layers = receive(this.layers, {
        sequence,
        inventoryAccount: this.accounts.get(sequence) ?? "",
        quantityMicros: movement.quantity_micros,
        costMinor: movement.cost_minor,
      });
    } else if (kind === "issue") this.issue(movement);
    else if (kind === "purchase_return") this.purchaseReturn(movement);
    else if (kind === "issue_reversal" || kind === "purchase_return_reversal")
      this.layers = restore(this.layers, this.consumptionsOf(reverses ?? 0));
    else if (kind === "receipt_reversal" || kind === "sales_return_reversal") {
      this.layers = reverseReceipt(this.layers, reverses ?? 0).layers;
      if (kind === "sales_return_reversal") this.addReturned(this.movement(reverses), -1);
    } else throw new Error(`replay: unknown kind ${kind}`);
  }

  private issue({ sequence, quantity_micros: quantity }: StoredMovement): void {
    const result = consume(this.layers, quantity);
    if (!result.ok) throw new Error("replay short");
    expect(result.issue.consumptions, `issue ${sequence}`).toEqual(this.consumptionsOf(sequence));
    this.layers = result.layers;
  }

  /** D697: the cost taken from the source layer alone, as one consumption of that layer. */
  private purchaseReturn(movement: StoredMovement): void {
    const source = movement.source_sequence ?? 0;
    const layer = this.layers.find((item) => item.sequence === source);
    if (!layer) throw new Error(`replay: no layer ${source}`);
    const cost = purchaseReturnCost(layer, movement.quantity_micros);
    expect(cost, `purchase return ${movement.sequence}`).toEqual({
      ok: true,
      costMinor: movement.cost_minor,
    });
    const taken = consume([layer], movement.quantity_micros);
    if (!taken.ok) throw new Error("replay short");
    expect(taken.issue.consumptions).toEqual(this.consumptionsOf(movement.sequence));
    this.layers = this.layers.map((item) => (item === layer ? taken.layers[0] : item));
  }

  /**
   * D698: a credit's sales returns from one issue are one plan over the issue's consumptions and
   * what earlier returns took back; its lines must be the stored movements, account by account.
   */
  private checkSalesReturn(first: StoredMovement): void {
    if (this.planned.has(first.sequence)) return;
    const group = this.stored.movements.filter(
      (item) =>
        item.kind === "sales_return" &&
        item.credit_id === first.credit_id &&
        item.source_sequence === first.source_sequence,
    );
    const source = first.source_sequence ?? 0;
    const quantity = group.reduce((sum, item) => sum + item.quantity_micros, 0);
    const plan = salesReturnPlan(
      this.consumptionsOf(source),
      this.returned.get(source) ?? 0,
      quantity,
    );
    if (!plan.ok) throw new Error(`replay: sales return ${first.sequence} over issued`);
    expect(
      plan.lines.map(({ inventoryAccount, quantityMicros, costMinor }) => ({
        inventoryAccount,
        quantityMicros,
        costMinor,
      })),
      `sales return ${first.sequence}`,
    ).toEqual(
      group.map((item) => ({
        inventoryAccount: this.accounts.get(item.sequence),
        quantityMicros: item.quantity_micros,
        costMinor: item.cost_minor,
      })),
    );
    for (const item of group) {
      this.planned.add(item.sequence);
      this.addReturned(item, 1);
    }
  }

  private addReturned(movement: StoredMovement, sign: 1 | -1): void {
    const source = movement.source_sequence ?? 0;
    this.returned.set(source, (this.returned.get(source) ?? 0) + sign * movement.quantity_micros);
  }

  private movement(sequence: number | null): StoredMovement {
    const found = this.movements.get(sequence ?? 0);
    if (!found) throw new Error(`replay: no movement ${sequence}`);
    return found;
  }

  private consumptionsOf(sequence: number): FifoConsumption[] {
    return this.stored.consumptions
      .filter((consumption) => consumption.movementSequence === sequence)
      .map(({ movementSequence: _, ...consumption }) => consumption);
  }
}
