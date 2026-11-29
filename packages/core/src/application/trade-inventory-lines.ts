import {
  productAccount,
  quantityMicros,
  tradeDocumentError,
  type TradeConfig,
  type TradeInvoiceCommand,
  type TradeInvoiceLineInput,
  type TradeProductAccountRole,
  type TradeProductType,
  type TradeSide,
} from "@erp/core/domain";
import type { InvoiceResolvedLine } from "./trade-invoice-calculation.ts";

type LineRoles = Partial<Record<TradeProductType, TradeProductAccountRole>>;
// INV-03: purchases debit stock to its inventory account; INV-04: sales credit its revenue account.
const invoiceLineRoles: Record<TradeSide, LineRoles> = {
  AP: { expense: "expenseAccount", stock: "inventoryAccount" },
  AR: { service: "revenueAccount", stock: "revenueAccount" },
};

/** The account (and its role) an invoice or order line of `product` posts its amount to. */
export function invoiceLineAccount(
  side: TradeSide,
  product: TradeConfig<"tradeProduct">,
  path: string,
): { readonly account: string; readonly role: TradeProductAccountRole } {
  const role = invoiceLineRoles[side][product.data.type];
  const account = role ? productAccount(product.data, role) : null;
  if (!role || account === null) tradeDocumentError(path, "product");
  return { account, role };
}

export const isStockProduct = (product: TradeConfig<"tradeProduct">) =>
  product.data.type === "stock";

/** A line quantity as the exact integer micros inventory rows store. */
export function inventoryQuantityMicros(quantity: string, path: string): number {
  const micros = quantityMicros(quantity);
  if (micros > BigInt(Number.MAX_SAFE_INTEGER)) tradeDocumentError(path, "quantity");
  return Number(micros);
}

/** One stock line of an invoice with its exact quantity; `index` is its position in the command. */
export interface StockLine {
  readonly index: number;
  readonly line: TradeInvoiceLineInput;
  readonly product: InvoiceResolvedLine["product"];
  readonly quantityMicros: number;
}

/** The invoice's stock lines in line order. */
export function stockLines(
  command: TradeInvoiceCommand,
  resolved: readonly InvoiceResolvedLine[],
): StockLine[] {
  return command.lines.flatMap((line, index) => {
    const { product } = resolved[index];
    if (!isStockProduct(product)) return [];
    const micros = inventoryQuantityMicros(line.quantity, `lines.${index}.quantity`);
    return [{ index, line, product, quantityMicros: micros }];
  });
}

/** Each value once, in first-seen order. */
export const distinct = <T>(values: readonly T[]): T[] => [...new Set(values)];

/** The posted invoice that inventory movements reference (D656). */
export interface PostedInvoice {
  readonly company: string;
  readonly documentId: string;
  readonly accountingDate: string;
  readonly journalId: string;
}
