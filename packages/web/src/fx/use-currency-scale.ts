import { useCallback, useSyncExternalStore } from "react";
import { type QueryClient, useQueryClient } from "@tanstack/react-query";
import type { FxCurrencyDto } from "@erp/core/contracts/fx";

// FX-08a: each foreign code's scale, read once per company and code through the FX-02 by-code
// endpoint. Callers ask for a code while rendering; the first ask starts the read, later asks
// (and other rows with the same code) share it. A failed read stays failed until `retry`.
// The FX-03 client loads on the first foreign code, so trade routes do not carry its schemas.
export type CurrencyScale =
  | { readonly kind: "ready"; readonly scale: number }
  | { readonly kind: "pending" }
  | { readonly kind: "failed" };

const PENDING: CurrencyScale = { kind: "pending" };
const FAILED: CurrencyScale = { kind: "failed" };

const scaleKey = (company: string, code: string) => ["fx-currency-scale", company, code];
const ownedBy = (key: readonly unknown[], company: string) =>
  key[0] === "fx-currency-scale" && key[1] === company;

function currencyQueries(client: QueryClient, company: string) {
  return client
    .getQueryCache()
    .findAll({ predicate: ({ queryKey }) => ownedBy(queryKey, company) });
}

/** A string that changes whenever a code of this company is read, fails or is dropped. */
function snapshotOf(client: QueryClient, company: string): string {
  return currencyQueries(client, company)
    .map(({ queryKey, state }) => `${String(queryKey[2])}:${state.status}`)
    .sort()
    .join(",");
}

function startRead(client: QueryClient, company: string, code: string) {
  const queryKey = scaleKey(company, code);
  if (client.getQueryState(queryKey)) return;
  void client.prefetchQuery({
    queryKey,
    queryFn: async ({ signal }) => {
      const { fetchCurrency } = await import("./fx-api.ts");
      return fetchCurrency(company, code, signal);
    },
    staleTime: Infinity,
    retry: false,
  });
}

export function useCurrencyScale(company: string) {
  const client = useQueryClient();
  const subscribe = useCallback(
    (notify: () => void) =>
      client.getQueryCache().subscribe(({ query }) => {
        if (ownedBy(query.queryKey, company)) notify();
      }),
    [client, company],
  );
  const snapshot = useSyncExternalStore(subscribe, () => snapshotOf(client, company));
  const scaleOf = (code: string): CurrencyScale => {
    const state = client.getQueryState<FxCurrencyDto>(scaleKey(company, code));
    if (state?.data) return { kind: "ready", scale: state.data.scale };
    if (state?.status === "error") return FAILED;
    // Reading the cache during render is pure; the read itself starts after this render.
    if (!state) queueMicrotask(() => startRead(client, company, code));
    return PENDING;
  };
  const failed = snapshot.split(",").some((entry) => entry.endsWith(":error"));
  const retry = () =>
    client.removeQueries({
      predicate: ({ queryKey, state }) => ownedBy(queryKey, company) && state.status === "error",
    });
  return { scaleOf, failed, retry };
}
