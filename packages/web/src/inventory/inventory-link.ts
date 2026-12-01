import { inventoryListQuerySchema } from "@erp/core/contracts/inventory";
import { companyCodeSchema } from "@erp/core/contracts/master-data";
import { addressParams } from "../trade-invoices/invoice-link.ts";

/** The list filters; empty means "not given" (no prefix, stock now). */
export type InventoryFilter = { prefix: string; asOf: string };
export const noInventoryFilter: InventoryFilter = { prefix: "", asOf: "" };
const filterKeys = ["prefix", "asOf"] as const;
const managedKeys = ["company", "product", ...filterKeys] as const;
export type LinkChange = Partial<Record<(typeof managedKeys)[number], string | null>>;

/**
 * The applied filters from the address. A value the list API would reject (same schema) makes the
 * whole set ignored, and the page says so.
 */
export function linkFilter(params: URLSearchParams, company: string) {
  const given = Object.fromEntries(
    filterKeys.flatMap((key) => (params.get(key) ? [[key, params.get(key) as string]] : [])),
  );
  return inventoryListQuerySchema.safeParse({ company, ...given }).success
    ? { applied: { ...noInventoryFilter, ...given }, broken: false }
    : { applied: noInventoryFilter, broken: true };
}

/** The product to open from the address; a malformed code is reported instead of opened. */
export function linkProduct(params: URLSearchParams) {
  const raw = params.get("product") || null;
  const malformed = raw !== null && !companyCodeSchema.safeParse(raw).success;
  return { product: malformed ? null : raw, malformed, raw };
}

/**
 * The address after `change`, merged with the address as it is now (an earlier write may not have
 * re-rendered yet): each managed key is set once or deleted when empty; other keys stay.
 */
export function nextAddress(change: LinkChange): URLSearchParams {
  const next = addressParams();
  for (const key of managedKeys) {
    const value = key in change ? change[key] : next.get(key);
    if (value) next.set(key, value);
    else next.delete(key);
  }
  return next;
}
