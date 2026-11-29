import {
  formatMicros,
  type TradeCalculation,
  type TradeInventoryIssueLine,
  type TradeInventoryPlan,
  type TradeInvoiceCommand,
} from "@erp/core/domain";
import {
  consumeLines,
  type FifoIssue,
  INSUFFICIENT_STOCK,
  type InsufficientStock,
} from "../domain/inventory-fifo.ts";
import { required } from "./trade-action-context.ts";
import type { InvoiceResolvedLine } from "./trade-invoice-calculation.ts";
import { assertInventoryDate } from "./trade-inventory-dates.ts";
import { TradeInventoryError } from "./trade-inventory-errors.ts";
import {
  distinct,
  inventoryQuantityMicros,
  type PostedInvoice,
  type StockLine,
  stockLines,
} from "./trade-inventory-lines.ts";
import type {
  InventoryConsumption,
  TradeInventoryRepository,
} from "./trade-inventory-repository.ts";

type IssueReads = Pick<TradeInventoryRepository, "inventoryHighWater" | "inventoryOpenLayers">;

/**
 * D648/§4: each stock line of a sale issues FIFO from the product's open layers, lines of one
 * product in line order. Short stock is refused before anything is planned (C3).
 */
export async function planInventoryIssue(
  repo: IssueReads,
  command: TradeInvoiceCommand,
  resolved: readonly InvoiceResolvedLine[],
  calculation: TradeCalculation,
): Promise<TradeInventoryPlan> {
  const stock = stockLines(command, resolved);
  const products = distinct(stock.map(({ product }) => product.code));
  await assertInventoryDate(repo, command.company, products, command.accountingDate);
  const issues = new Map<number, FifoIssue>();
  for (const product of products) {
    const group = stock.filter((line) => line.product.code === product);
    for (const [lineNo, issue] of await issueGroup(repo, command.company, group))
      issues.set(lineNo, issue);
  }
  const lines = stock.map((line) =>
    issueLine(line, required(issues.get(line.index + 1) ?? null), calculation),
  );
  return { lines };
}

/** One product's lines consumed together, so a short total refuses the whole group. */
async function issueGroup(
  repo: IssueReads,
  company: string,
  group: readonly StockLine[],
): Promise<ReadonlyMap<number, FifoIssue>> {
  const [first] = group;
  const layers = await repo.inventoryOpenLayers(company, first.product.code);
  const result = consumeLines(
    layers,
    group.map((line) => ({ lineNumber: line.index + 1, quantityMicros: line.quantityMicros })),
  );
  if (!result.ok) throw insufficientStock(first, result);
  return result.issues;
}

function insufficientStock(first: StockLine, short: InsufficientStock): TradeInventoryError {
  return new TradeInventoryError(INSUFFICIENT_STOCK, `lines.${first.index}.quantity`, {
    product: first.product.code,
    availableQuantity: formatMicros(BigInt(short.availableMicros)),
    requiredQuantity: formatMicros(BigInt(short.requiredMicros)),
  });
}

function issueLine(
  { index, line, product }: StockLine,
  issue: FifoIssue,
  calculation: TradeCalculation,
): TradeInventoryIssueLine {
  return {
    kind: "issue",
    lineId: line.lineId,
    lineNo: index + 1,
    product: product.code,
    quantity: line.quantity,
    cogsAccount: required(product.data.cogsAccount ?? null),
    cost: issue.costMinor,
    margin: calculation.lines[index].net - issue.costMinor,
    consumptions: issue.consumptions.map((taken) => ({
      layerSequence: taken.layerSequence,
      inventoryAccount: taken.inventoryAccount,
      quantity: formatMicros(BigInt(taken.quantityMicros)),
      cost: taken.costMinor,
    })),
  };
}

type IssueWrites = Pick<
  TradeInventoryRepository,
  | "insertInventoryMovement"
  | "insertInventoryConsumption"
  | "inventoryLayer"
  | "updateInventoryLayerRemaining"
>;

/** D656: one issue movement, then what it takes from each layer. */
export async function writeIssueLine(
  repo: IssueWrites,
  posted: PostedInvoice,
  line: TradeInventoryIssueLine,
): Promise<void> {
  const movementSequence = await repo.insertInventoryMovement({
    ...posted,
    kind: "issue",
    product: line.product,
    lineId: line.lineId,
    quantityMicros: inventoryQuantityMicros(line.quantity, line.lineId),
    costMinor: line.cost,
    reversesSequence: null,
  });
  for (const taken of line.consumptions)
    await takeFromLayer(repo, {
      company: posted.company,
      movementSequence,
      layerSequence: taken.layerSequence,
      inventoryAccount: taken.inventoryAccount,
      quantityMicros: inventoryQuantityMicros(taken.quantity, line.lineId),
      costMinor: taken.cost,
    });
}

/** Records one consumption and lowers its layer's remaining by the same quantity and cost. */
async function takeFromLayer(repo: IssueWrites, consumption: InventoryConsumption): Promise<void> {
  await repo.insertInventoryConsumption(consumption);
  const { company, layerSequence } = consumption;
  const layer = required(await repo.inventoryLayer(company, layerSequence));
  await repo.updateInventoryLayerRemaining({
    company,
    sequence: layerSequence,
    remainingQuantityMicros: layer.remainingQuantityMicros - consumption.quantityMicros,
    remainingCostMinor: layer.remainingCostMinor - consumption.costMinor,
  });
}
