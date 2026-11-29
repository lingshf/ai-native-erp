import {
  productAccount,
  quantityMicros,
  tradeDocumentError,
  type TradeConfig,
  type TradeProductAccountRole,
  type TradeProductType,
  type TradeSide,
} from "@erp/core/domain";

type LineRoles = Partial<Record<TradeProductType, TradeProductAccountRole>>;
// INV-03: purchases debit stock to its inventory account; INV-04 adds AR stock (revenueAccount).
const invoiceLineRoles: Record<TradeSide, LineRoles> = {
  AP: { expense: "expenseAccount", stock: "inventoryAccount" },
  AR: { service: "revenueAccount" },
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
