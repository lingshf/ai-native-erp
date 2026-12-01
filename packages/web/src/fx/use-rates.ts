import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import type { FxRateDto } from "@erp/core/contracts/fx";
import { fetchRatePage, type RatePage, ratePagesKey, refetchFirstPage } from "./fx-api.ts";
import type { RateFilter } from "./fx-address.ts";

/** One currency's versions, 100 a page in (valid from, version) order; [Next page] appends. */
export function useRates(company: string, filter: RateFilter & { currency: string }) {
  const client = useQueryClient();
  const key = ratePagesKey(company, filter);
  const pages = useInfiniteQuery({
    queryKey: key,
    initialPageParam: "",
    queryFn: ({ pageParam, signal }) => fetchRatePage(company, filter, pageParam, signal),
    getNextPageParam: (page: RatePage) => page.nextCursor ?? undefined,
  });
  const loaded = pages.data?.pages ?? [];
  const rows = loaded.flatMap((page) => page.items);
  return {
    pages,
    rows,
    highest: highestVersions(loaded),
    reload: () => refetchFirstPage(client, key),
  };
}

/**
 * The highest version of each valid-from day. Days before the last loaded row's are complete
 * (ascending order); the last day's highest comes from the `effective` read of the last page,
 * because later versions of that day may sit on the next page (task book "分页与更正版本").
 */
export function highestVersions(pages: readonly RatePage[]) {
  const highest = new Map<string, number>();
  const raise = (date: string, version: number) =>
    highest.set(date, Math.max(highest.get(date) ?? 0, version));
  for (const row of pages.flatMap((page) => page.items)) raise(row.validFrom, row.version);
  const latest = pages.at(-1)?.latest;
  if (latest) raise(latest.date, latest.version);
  return highest;
}

/** The correcting version of `row`, or null when `row` is the current version of its day. */
export function correctedBy(row: FxRateDto, highest: ReadonlyMap<string, number>) {
  const top = highest.get(row.validFrom) ?? row.version;
  return top > row.version ? top : null;
}
