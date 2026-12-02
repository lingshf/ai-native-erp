import { useCallback, useEffect, useSyncExternalStore } from "react";
import { type Query, type QueryClient, QueryObserver, useQueryClient } from "@tanstack/react-query";
import type { FxCurrencyDto } from "@erp/core/contracts/fx";

// FX-08a: each foreign code's scale, read once per company and code through the FX-02 by-code
// endpoint. A component that shows records declares their codes with `useScaleReads`; its query
// observers subscribe after commit and start the reads, so formatting (`scaleOf`) only reads the cache and a
// render React abandons starts nothing. Only a failed code some mounted component still shows
// counts as failed, until `retry`. The FX-03 client loads on the first read, so trade routes do
// not carry its schemas.
export type CurrencyScale =
  | { readonly kind: "ready"; readonly scale: number }
  | { readonly kind: "pending" }
  | { readonly kind: "failed" };

const PENDING: CurrencyScale = { kind: "pending" };
const FAILED: CurrencyScale = { kind: "failed" };

const scaleKey = (company: string, code: string) => ["fx-currency-scale", company, code];
const ownedBy = (key: readonly unknown[], company: string) =>
  key[0] === "fx-currency-scale" && key[1] === company;
const shownFailure = (query: Query) =>
  query.state.status === "error" && query.getObserversCount() > 0;

const scaleQuery = (company: string, code: string) => ({
  queryKey: scaleKey(company, code),
  queryFn: async ({ signal }: { signal: AbortSignal }) => {
    const { fetchCurrency } = await import("./fx-api.ts");
    return fetchCurrency(company, code, signal);
  },
  staleTime: Infinity,
  retry: false,
});

/** Reads the scales of `codes` while the calling component is mounted. */
export function useScaleReads(company: string, codes: readonly string[]) {
  const client = useQueryClient();
  const list = codes.join(",");
  useEffect(() => {
    const observers = list
      .split(",")
      .filter(Boolean)
      .map((code) => new QueryObserver(client, scaleQuery(company, code)));
    const stops = observers.map((observer) => observer.subscribe(() => {}));
    return () => {
      for (const stop of stops) stop();
    };
  }, [client, company, list]);
}

/** A string that changes whenever a code of this company is read, fails, or gains or loses its viewers. */
function snapshotOf(client: QueryClient, company: string): string {
  return client
    .getQueryCache()
    .findAll({ predicate: ({ queryKey }) => ownedBy(queryKey, company) })
    .map((query) => `${String(query.queryKey[2])}:${query.state.status}:${shownFailure(query)}`)
    .sort()
    .join(",");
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
    return state?.status === "error" ? FAILED : PENDING;
  };
  const failed = snapshot.split(",").some((entry) => entry.endsWith(":true"));
  const retry = () =>
    void client.resetQueries({
      predicate: (query) => ownedBy(query.queryKey, company) && query.state.status === "error",
    });
  return { scaleOf, failed, retry };
}
