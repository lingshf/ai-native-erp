import type { TradeInventoryIssueLine } from "@erp/core/domain";
import { required } from "./trade-action-context.ts";
import { distinct, inventoryQuantityMicros, type PostedInvoice } from "./trade-inventory-lines.ts";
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
  const sequences = distinct(consumptions.map((taken) => taken.layerSequence));
  const layers = await repo.inventoryLayers(posted.company, sequences);
  for (const sequence of sequences) {
    const layer = required(layers.find((candidate) => candidate.sequence === sequence) ?? null);
    await repo.updateInventoryLayerRemaining(lowered(layer, consumptions));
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

/** The layer's remaining after every consumption of it; the plan guarantees it stays ≥ 0. */
function lowered(
  layer: InventoryLayer,
  consumptions: readonly InventoryConsumption[],
): InventoryLayerRemaining {
  const own = consumptions.filter((taken) => taken.layerSequence === layer.sequence);
  return {
    company: layer.company,
    sequence: layer.sequence,
    remainingQuantityMicros: own.reduce(
      (left, taken) => left - taken.quantityMicros,
      layer.remainingQuantityMicros,
    ),
    remainingCostMinor: own.reduce(
      (left, taken) => left - taken.costMinor,
      layer.remainingCostMinor,
    ),
  };
}
