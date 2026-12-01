import type { TradeInventoryIssueLine } from "@erp/core/domain";
import { required } from "./trade-action-context.ts";
import { inventoryQuantityMicros, type PostedInvoice } from "./trade-inventory-lines.ts";
import type {
  InventoryConsumption,
  InventoryLayer,
  InventoryLayerRemaining,
  TradeInventoryRepository,
} from "./trade-inventory-repository.ts";

type IssueWrites = Pick<
  TradeInventoryRepository,
  | "insertInventoryMovement"
  | "insertInventoryConsumption"
  | "inventoryLayers"
  | "updateInventoryLayerRemaining"
>;

type Taken = { readonly quantityMicros: number; readonly costMinor: number };

/**
 * D656: one issue movement per line with what it took from each layer, then every touched layer
 * read once and lowered once by all the invoice took from it.
 */
export async function writeIssueLines(
  repo: IssueWrites,
  posted: PostedInvoice,
  lines: readonly TradeInventoryIssueLine[],
): Promise<void> {
  const consumptions: InventoryConsumption[] = [];
  for (const line of lines) consumptions.push(...(await writeIssueLine(repo, posted, line)));
  const takenByLayer = tallied(consumptions);
  const layers = await repo.inventoryLayers(posted.company, [...takenByLayer.keys()]);
  const bySequence = new Map(layers.map((layer) => [layer.sequence, layer]));
  for (const [sequence, taken] of takenByLayer) {
    const layer = required(bySequence.get(sequence) ?? null);
    await repo.updateInventoryLayerRemaining(lowered(layer, taken));
  }
}

/** Inserts one line's issue movement and consumptions, returning the consumptions. */
async function writeIssueLine(
  repo: IssueWrites,
  posted: PostedInvoice,
  line: TradeInventoryIssueLine,
): Promise<InventoryConsumption[]> {
  const movementSequence = await repo.insertInventoryMovement({
    ...posted,
    kind: "issue",
    product: line.product,
    lineId: line.lineId,
    quantityMicros: inventoryQuantityMicros(line.quantity, line.lineId),
    costMinor: line.cost,
    reversesSequence: null,
    creditId: null,
    sourceSequence: null,
    countId: null,
    countLineNo: null,
  });
  const consumptions = line.consumptions.map((taken) => ({
    company: posted.company,
    movementSequence,
    layerSequence: taken.layerSequence,
    inventoryAccount: taken.inventoryAccount,
    quantityMicros: inventoryQuantityMicros(taken.quantity, line.lineId),
    costMinor: taken.cost,
  }));
  for (const consumption of consumptions) await repo.insertInventoryConsumption(consumption);
  return consumptions;
}

/** Quantity and cost taken from each layer, summed in one pass (insertion order kept). */
function tallied(consumptions: readonly InventoryConsumption[]): Map<number, Taken> {
  const totals = new Map<number, Taken>();
  for (const { layerSequence, quantityMicros, costMinor } of consumptions) {
    const total = totals.get(layerSequence) ?? { quantityMicros: 0, costMinor: 0 };
    totals.set(layerSequence, {
      quantityMicros: total.quantityMicros + quantityMicros,
      costMinor: total.costMinor + costMinor,
    });
  }
  return totals;
}

/** The layer's remaining after all that was taken from it; the plan guarantees it stays >= 0. */
function lowered(layer: InventoryLayer, taken: Taken): InventoryLayerRemaining {
  return {
    company: layer.company,
    sequence: layer.sequence,
    remainingQuantityMicros: layer.remainingQuantityMicros - taken.quantityMicros,
    remainingCostMinor: layer.remainingCostMinor - taken.costMinor,
  };
}
