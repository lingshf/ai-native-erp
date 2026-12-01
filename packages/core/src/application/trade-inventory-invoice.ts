import type {
  TradeCalculation,
  TradeInventoryPlan,
  TradeInvoiceCommand,
  TradeInvoiceReceipt,
} from "@erp/core/domain";
import type { InvoiceResolvedLine } from "./trade-invoice-calculation.ts";
import { planInventoryIssue } from "./trade-inventory-issue.ts";
import { writeIssueLines } from "./trade-inventory-issue-write.ts";
import type { PostedInvoice } from "./trade-inventory-lines.ts";
import { planInventoryReceipt, writeReceiptLine } from "./trade-inventory-receipt.ts";
import type { TradeInventoryRepository } from "./trade-inventory-repository.ts";

/**
 * A purchase receives its stock lines (INV-03) at their posted accounting-currency expense;
 * a sale issues them FIFO (INV-04).
 */
export function planInvoiceInventory(
  repo: Pick<TradeInventoryRepository, "inventoryHighWater" | "inventoryOpenLayers">,
  command: TradeInvoiceCommand,
  resolved: readonly InvoiceResolvedLine[],
  calculation: TradeCalculation,
  posted: readonly { readonly expense: number }[],
): Promise<TradeInventoryPlan> {
  return command.side === "AP"
    ? planInventoryReceipt(repo, command, resolved, posted)
    : planInventoryIssue(repo, command, resolved, calculation);
}

/** D656: written after the invoice, its lines and its journal, which the movements reference. */
export async function writeInvoiceInventory(
  repo: TradeInventoryRepository,
  posted: PostedInvoice,
  plan: TradeInventoryPlan,
): Promise<void> {
  for (const line of plan.lines)
    if (line.kind === "receipt") await writeReceiptLine(repo, posted, line);
  const issues = plan.lines.flatMap((line) => (line.kind === "issue" ? [line] : []));
  if (issues.length) await writeIssueLines(repo, posted, issues);
}

/** The receipt's inventory block: present only when the invoice moved stock. */
export const inventoryReceiptField = (
  plan: TradeInventoryPlan,
): Pick<TradeInvoiceReceipt, "inventory"> => (plan.lines.length ? { inventory: plan } : {});
