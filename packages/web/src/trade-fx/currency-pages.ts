import type { ContractSchema } from "@erp/core/contracts/master-data";
import { masterRequest } from "../master-data-client.ts";

// FX-08b (D829): the currency register read for the entry picker, kept in the FX entry chunk.
// It checks only what the picker shows instead of importing the FX-02 contract, whose schemas
// would split the FX-03 client chunk (fx/fx-api.ts) and change the FxRates route.
export type CurrencyPage = {
  items: { code: string; active: boolean }[];
  nextCursor: string | null;
};

const isRow = (row: unknown) => {
  const { code, active } = (row ?? {}) as Record<string, unknown>;
  return typeof code === "string" && /^[A-Z]{3}$/u.test(code) && typeof active === "boolean";
};

function isPage(value: unknown): value is CurrencyPage {
  const { items, nextCursor } = (value ?? {}) as Record<string, unknown>;
  const cursor = nextCursor === null || typeof nextCursor === "string";
  return Array.isArray(items) && items.every(isRow) && cursor;
}

// masterRequest reads only `success` and `data` of the parse result.
const currencyPage = {
  safeParse: (value: unknown) =>
    isPage(value) ? { success: true, data: value } : { success: false },
} as unknown as ContractSchema<CurrencyPage>;

export function fetchCurrencyPage(company: string, cursor: string, signal: AbortSignal) {
  const query = new URLSearchParams({ limit: "100", ...(cursor && { cursor }) });
  const path = `/api/v1/companies/${encodeURIComponent(company)}/currencies?${query}`;
  return masterRequest(path, currencyPage, { signal });
}
