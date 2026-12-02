import { nextAddress } from "../inventory-link.ts";

/** §16.12: `view=counts` opens the stock counts; any other value is the stock view. */
export const isCountsView = (params: URLSearchParams) => params.get("view") === "counts";

/** The address with the inventory view and the open count set, or deleted when null. */
export function countAddress(change: { view?: "counts" | null; count?: string | null }) {
  const next = nextAddress(change.view === undefined ? {} : { product: null });
  for (const key of ["view", "count"] as const)
    if (key in change) {
      const value = change[key];
      if (value) next.set(key, value);
      else next.delete(key);
    }
  return next;
}

export const countHref = (company: string, count: string) =>
  `#/inventory?${new URLSearchParams({ company, view: "counts", count })}`;
export const invoiceHref = (company: string, invoice: string) =>
  `#/trade-invoices?${new URLSearchParams({ company, invoice })}`;
