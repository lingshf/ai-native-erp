import { MasterDataFailure } from "../master-data-client.ts";

// design/inventory-design.md §5, §15.11: the inventory rejections and the params each one carries.
export type InventoryRejection =
  | { reason: "INVENTORY_DATE_ORDER"; earliestDate: string }
  | {
      reason: "INSUFFICIENT_STOCK";
      product: string;
      availableQuantity: string;
      requiredQuantity: string;
    }
  | { reason: "INVENTORY_RETURN_LAYER_SHORT"; product: string; available: string; required: string }
  | { reason: "INVENTORY_CANCEL_ORDER"; laterDocuments: string[]; laterCredits: string[] }
  | { reason: "INVENTORY_CREDIT_UNSUPPORTED" };

export const rejectionKey = {
  INVENTORY_DATE_ORDER: "tinv.issue.inventoryDateOrder",
  INSUFFICIENT_STOCK: "tinv.issue.inventoryInsufficientStock",
  INVENTORY_RETURN_LAYER_SHORT: "tinv.issue.inventoryReturnLayerShort",
  INVENTORY_CANCEL_ORDER: "tinv.issue.inventoryCancelOrder",
  INVENTORY_CREDIT_UNSUPPORTED: "tinv.issue.inventoryCreditUnsupported",
} as const satisfies Record<InventoryRejection["reason"], string>;

const rejectionKeys: ReadonlySet<string> = new Set(Object.values(rejectionKey));
/** Whether an issue key is an inventory rejection, whether or not its display facts parsed. */
export const isInventoryRejectionKey = (key: string) => rejectionKeys.has(key);

type Params = Record<string, unknown>;
const text = (params: Params, name: string) =>
  typeof params[name] === "string" ? params[name] : null;
const list = (params: Params, name: string) =>
  (text(params, name) ?? "").split(",").filter(Boolean);

function fromParams(params: Params): InventoryRejection | null {
  switch (params.reason) {
    case "INVENTORY_DATE_ORDER": {
      const earliestDate = text(params, "earliestDate");
      return earliestDate ? { reason: params.reason, earliestDate } : null;
    }
    case "INSUFFICIENT_STOCK": {
      const product = text(params, "product");
      const availableQuantity = text(params, "availableQuantity");
      const requiredQuantity = text(params, "requiredQuantity");
      return product && availableQuantity && requiredQuantity
        ? { reason: params.reason, product, availableQuantity, requiredQuantity }
        : null;
    }
    case "INVENTORY_RETURN_LAYER_SHORT": {
      const product = text(params, "product");
      const available = text(params, "available");
      const required = text(params, "required");
      return product && available && required
        ? { reason: params.reason, product, available, required }
        : null;
    }
    case "INVENTORY_CANCEL_ORDER":
      return {
        reason: params.reason,
        laterDocuments: list(params, "laterDocuments"),
        laterCredits: list(params, "laterCredits"),
      };
    case "INVENTORY_CREDIT_UNSUPPORTED":
      return { reason: params.reason };
    default:
      return null;
  }
}

/** The inventory rejection an API failure carries, or null when it is anything else. */
export function inventoryRejection(error: unknown): InventoryRejection | null {
  if (!(error instanceof MasterDataFailure) || !error.detail) return null;
  return fromParams(error.detail.params);
}

/** Router path of an invoice's detail on the invoice page (it reads `company` and `invoice`). */
export const invoicePath = (company: string, documentId: string) =>
  `/trade-invoices?${new URLSearchParams({ company, invoice: documentId })}`;

/** The id of the entry input an error path points at: header fields and line fields. */
export function fieldId(path: string): string {
  const line = /^lines\.(\d+)\.(\w+)$/u.exec(path);
  return line ? `tinv-line-${line[1]}-${line[2]}` : `tinv-${path}`;
}
