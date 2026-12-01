import { formatMicros, tradeDocumentError, type TradeDocumentRecord } from "@erp/core/domain";
import { purchaseReturnCost, salesReturnPlan } from "../domain/inventory-returns.ts";
import { required, type TradeActionContext } from "./trade-action-context.ts";
import type { CreditLinePrice } from "./trade-action-credit-line.ts";
import { assertLastGroup, type InventoryCancelPlan } from "./trade-inventory-cancel.ts";

import type { InventoryReturnSource } from "./trade-inventory-credit.ts";
import { assertInventoryDate } from "./trade-inventory-dates.ts";
import { INVENTORY_RETURN_LAYER_SHORT, TradeInventoryError } from "./trade-inventory-errors.ts";
import { type InventoryReturnAmount, inventoryReturnPostings } from "./trade-inventory-journal.ts";
import { distinct } from "./trade-inventory-lines.ts";
import type { InventoryMovement } from "./trade-inventory-repository.ts";

/** One return movement to write (§15.2, §15.3): its source, account, quantity and cost. */
export interface InventoryReturnEntry {
  readonly kind: "purchase_return" | "sales_return";
  readonly source: InventoryMovement;
  readonly inventoryAccount: string;
  readonly quantityMicros: number;
  readonly costMinor: number;
}
/** The returns a credit note writes after its action (D656), dated on the credit (R2). */
export interface InventoryReturnPlan {
  readonly kind: "return";
  readonly creditId: string;
  readonly accountingDate: string;
  readonly entries: readonly InventoryReturnEntry[];
}
/** The returns a credit cancellation reverses (§15.7), dated on the cancellation (R4). */
export interface InventoryReturnCancelPlan {
  readonly kind: "returnCancel";
  readonly accountingDate: string;
  readonly movements: readonly InventoryMovement[];
}
/** Every inventory write a trade action can carry to its confirmation. */
export type TradeInventoryActionPlan =
  | InventoryCancelPlan
  | InventoryReturnPlan
  | InventoryReturnCancelPlan;

/** What a credit note's returns need from the credit: the invoice, its side and line prices. */
export interface InventoryReturnInput {
  readonly invoice: TradeDocumentRecord;
  readonly side: "AP" | "AR";
  readonly returns: readonly InventoryReturnSource[];
  readonly prices: ReadonlyMap<string, CreditLinePrice>;
}
/** One credited stock line with its return movements, total cost and cost-of-sales account. */
interface CostedReturn {
  readonly line: InventoryReturnSource;
  readonly entries: readonly InventoryReturnEntry[];
  readonly cost: number;
  readonly cogsAccount: string;
}

/**
 * §15.2–§15.6, §15.8: costs the credited stock lines, checks the credit date (R2), posts inventory
 * and cost of sales on the credit's journal and shows the cost on its lines. A short layer is
 * refused here, before the fingerprint is compared (C3). Null for credits without stock lines.
 */
export async function planInventoryReturn(
  ctx: TradeActionContext,
  input: InventoryReturnInput,
): Promise<InventoryReturnPlan | null> {
  const { returns, side } = input;
  if (!returns.length) return null;
  const products = distinct(returns.map((line) => line.movement.product));
  await assertInventoryDate(ctx.repo, ctx.companyCode, products, ctx.day);
  const costed = side === "AP" ? await purchaseReturns(ctx, input) : await salesReturns(ctx, input);
  await postReturns(ctx, input, costed);
  showReturnCosts(ctx, side, costed);
  const entries = costed.flatMap((item) => item.entries);
  ctx.dependencies.push(entries);
  return { kind: "return", creditId: ctx.actionId, accountingDate: ctx.day, entries };
}

/** D697: each line takes from the one layer its receipt opened; a short layer is refused. */
async function purchaseReturns(
  ctx: TradeActionContext,
  { invoice, returns }: InventoryReturnInput,
): Promise<CostedReturn[]> {
  const sequences = returns.map((line) => line.movement.sequence);
  const layers = await ctx.repo.inventoryLayers(ctx.companyCode, sequences);
  ctx.dependencies.push(layers);
  const costed: CostedReturn[] = [];
  for (const line of returns) {
    const layer = required(layers.find((item) => item.sequence === line.movement.sequence) ?? null);
    const result = purchaseReturnCost(layer, line.quantityMicros);
    if (!result.ok)
      throw new TradeInventoryError(INVENTORY_RETURN_LAYER_SHORT, `lines.${line.index}.quantity`, {
        product: layer.product,
        available: formatMicros(BigInt(result.availableMicros)),
        required: formatMicros(BigInt(result.requiredMicros)),
      });
    const entry = returnEntry("purchase_return", line, layer.inventoryAccount, result.costMinor);
    const cogsAccount = await purchaseCogsAccount(ctx, invoice, layer.product);
    costed.push({ line, entries: [entry], cost: result.costMinor, cogsAccount });
  }
  return costed;
}

/** §15.6: the rounding difference goes to the product's cost of sales as the invoice saw it. */
async function purchaseCogsAccount(
  ctx: TradeActionContext,
  invoice: TradeDocumentRecord,
  product: string,
): Promise<string> {
  const config = await ctx.repo.tradeConfig(
    ctx.companyCode,
    "tradeProduct",
    product,
    invoice.postedAt,
  );
  ctx.dependencies.push(config);
  return required(config?.kind === "tradeProduct" ? (config.data.cogsAccount ?? null) : null);
}

/** D698: each line takes back its issue's consumptions newest first, one entry per account. */
async function salesReturns(
  ctx: TradeActionContext,
  { invoice, returns }: InventoryReturnInput,
): Promise<CostedReturn[]> {
  const { repo, companyCode: company } = ctx;
  const sequences = returns.map((line) => line.movement.sequence);
  const consumptions = await repo.inventoryConsumptions(company, sequences);
  const returned = await repo.inventoryReturnedQuantities(company, sequences);
  ctx.dependencies.push(consumptions, [...returned]);
  return returns.map((line) => {
    const issue = line.movement.sequence;
    const own = consumptions.filter((consumption) => consumption.movementSequence === issue);
    const plan = salesReturnPlan(own, returned.get(issue) ?? 0, line.quantityMicros);
    // The credit quantity check already caps returns at the issued quantity.
    if (!plan.ok) tradeDocumentError(`lines.${line.index}.quantity`, "quantity");
    const entries = plan.lines.map((part) =>
      returnEntry("sales_return", line, part.inventoryAccount, part.costMinor, part.quantityMicros),
    );
    const cost = entries.reduce((total, entry) => total + entry.costMinor, 0);
    return { line, entries, cost, cogsAccount: issueCogsAccount(invoice, line.sourceLineId) };
  });
}

/** §15.6: the sale's own cost-of-sales account for the line, kept in its receipt. */
function issueCogsAccount(invoice: TradeDocumentRecord, lineId: string): string {
  const issue = invoice.snapshot.receipt.inventory?.lines.find(
    (line) => line.kind === "issue" && line.lineId === lineId,
  );
  return required(issue?.kind === "issue" ? issue.cogsAccount : null);
}

function returnEntry(
  kind: InventoryReturnEntry["kind"],
  line: InventoryReturnSource,
  inventoryAccount: string,
  costMinor: number,
  quantityMicros = line.quantityMicros,
): InventoryReturnEntry {
  return { kind, source: line.movement, inventoryAccount, quantityMicros, costMinor };
}

/**
 * D703: a purchase return credits inventory at layer cost and the rest of the credited price to
 * cost of sales; a sales return debits inventory and credits cost of sales at the returned cost.
 * Inventory lines come first, then cost of sales, grouped by account and dimensions (D662).
 */
async function postReturns(
  ctx: TradeActionContext,
  { side, prices }: InventoryReturnInput,
  costed: readonly CostedReturn[],
): Promise<void> {
  const priceOf = (line: InventoryReturnSource) => required(prices.get(line.sourceLineId) ?? null);
  const inventorySign = side === "AR" ? 1 : -1;
  const inventory = costed.flatMap(({ line, entries }) =>
    entries.map((entry) => ({
      account: entry.inventoryAccount,
      role: "inventoryAccount" as const,
      dimensions: priceOf(line).dimensions,
      minor: inventorySign * entry.costMinor,
    })),
  );
  const cogs = costed.map(({ line, cost, cogsAccount }) => ({
    account: cogsAccount,
    role: "cogsAccount" as const,
    dimensions: priceOf(line).dimensions,
    minor: side === "AR" ? -cost : cost - priceOf(line).price,
  }));
  const postings: InventoryReturnAmount[] = inventoryReturnPostings([...inventory, ...cogs]);
  for (const { account, role, dimensions, minor } of postings) {
    await ctx.account(account, role, side);
    ctx.push(account, minor > 0, Math.abs(minor), dimensions);
  }
}

/** §15.11: the preview's return cost, and for a sale its margin effect −(net − cost). */
function showReturnCosts(
  ctx: TradeActionContext,
  side: "AP" | "AR",
  costed: readonly CostedReturn[],
): void {
  for (const { line, cost } of costed) {
    const at = ctx.creditLines.findIndex((item) => item.sourceLineId === line.sourceLineId);
    const credit = ctx.creditLines[at];
    const margin = side === "AR" ? { marginEffect: cost - credit.net } : {};
    ctx.creditLines[at] = { ...credit, returnCost: cost, ...margin };
  }
}

/** §15.7, R4–R6: a credit's returns are reversed only while no later group moved the products. */
export async function planReturnCancel(
  ctx: TradeActionContext,
  creditId: string,
): Promise<InventoryReturnCancelPlan | null> {
  const { repo, companyCode: company, day } = ctx;
  const movements = (await repo.inventoryMovementsOfCredit(company, creditId)).filter(
    (movement) => movement.kind === "purchase_return" || movement.kind === "sales_return",
  );
  if (!movements.length) return null;
  const products = distinct(movements.map((movement) => movement.product));
  await assertInventoryDate(repo, company, products, day);
  await assertLastGroup(repo, products, movements[0], { kind: "credit", id: creditId });
  ctx.dependencies.push(movements);
  return { kind: "returnCancel", accountingDate: day, movements };
}
