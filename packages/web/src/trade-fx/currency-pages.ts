import { fxCurrencyPageSchema } from "@erp/core/contracts/fx";
import { masterRequest } from "../master-data-client.ts";

// FX-08b (D829): the currency register read for the entry picker, kept in the FX entry chunk so
// the FX-03 client (fx/fx-api.ts) and the FxRates route stay unchanged.
export type CurrencyPage = Awaited<ReturnType<typeof fetchCurrencyPage>>;

export function fetchCurrencyPage(company: string, cursor: string, signal: AbortSignal) {
  const query = new URLSearchParams({ limit: "100", ...(cursor && { cursor }) });
  const path = `/api/v1/companies/${encodeURIComponent(company)}/currencies?${query}`;
  return masterRequest(path, fxCurrencyPageSchema, { signal });
}