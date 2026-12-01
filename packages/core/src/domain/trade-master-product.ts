import { tradeError } from "./trade-master-checks.ts";
import { checkedAllowedTaxCodes } from "./trade-master-validation.ts";
import type { TradeProductData } from "./trade-master.ts";

export const tradeProductTypes = ["expense", "service", "stock"] as const;
export type TradeProductType = (typeof tradeProductTypes)[number];
export const tradeProductAccountRoles = [
  "expenseAccount",
  "revenueAccount",
  "inventoryAccount",
  "cogsAccount",
  "shrinkageAccount",
  "overageAccount",
] as const;
export type TradeProductAccountRole = (typeof tradeProductAccountRoles)[number];

/** The accounts each product type must carry; every other product account stays empty. */
export const requiredProductAccounts: Record<TradeProductType, readonly TradeProductAccountRole[]> =
  {
    expense: ["expenseAccount"],
    service: ["revenueAccount"],
    stock: [
      "revenueAccount",
      "inventoryAccount",
      "cogsAccount",
      "shrinkageAccount",
      "overageAccount",
    ],
  };

export function productAccount(
  data: TradeProductData,
  role: TradeProductAccountRole,
): string | null {
  return data[role] ?? null;
}

/**
 * Spells out every product account so saved and stored data compare equal. Unset INV-16
 * accounts are omitted so earlier product snapshots and preview fingerprints stay unchanged.
 */
export function withProductAccounts(data: TradeProductData): TradeProductData {
  const { shrinkageAccount, overageAccount, ...rest } = data;
  return {
    ...rest,
    inventoryAccount: productAccount(data, "inventoryAccount"),
    cogsAccount: productAccount(data, "cogsAccount"),
    ...(shrinkageAccount != null && { shrinkageAccount }),
    ...(overageAccount != null && { overageAccount }),
  };
}

export function validateTradeProduct(data: TradeProductData): void {
  if (!tradeProductTypes.includes(data.type)) tradeError("data.type", "shape");
  const required = requiredProductAccounts[data.type];
  for (const role of tradeProductAccountRoles)
    if (required.includes(role) !== (productAccount(data, role) !== null))
      tradeError("data.type", "shape");
  checkedAllowedTaxCodes(data.allowedTaxCodes);
}

/** D655: a saved product never moves into or out of `stock`; inventory layers depend on it. */
export function assertProductTypeKept(
  saved: TradeProductData | undefined,
  next: TradeProductData,
): void {
  if (saved && (saved.type === "stock") !== (next.type === "stock"))
    tradeError("data.type", "typeLocked");
}
