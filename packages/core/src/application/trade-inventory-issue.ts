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
import { distinct, type StockLine, stockLines } from "./trade-inventory-lines.ts";
import type { InventoryLayer, TradeInventoryRepository } from "./trade-inventory-repository.ts";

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
  const layers = await repo.inventoryOpenLayers(command.company, products);
  const issues = new Map<number, FifoIssue>();
  for (const product of products) {
    const group = stock.filter((line) => line.product.code === product);
    const own = layers.filter((layer) => layer.product === product);
    for (const [lineNo, issue] of issueGroup(own, group)) issues.set(lineNo, issue);
  }
  const lines = stock.map((line) =>
    issueLine(line, required(issues.get(line.index + 1) ?? null), calculation),
  );
  return { lines };
}

/** One product's lines consumed together, so a short total refuses the whole group. */
function issueGroup(
  layers: readonly InventoryLayer[],
  group: readonly StockLine[],
): ReadonlyMap<number, FifoIssue> {
  const [first] = group;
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
