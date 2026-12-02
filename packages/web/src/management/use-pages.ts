import { useEffect } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { type ContractSchema, periodsPageSchema } from "@erp/core/contracts/master-data";
import { masterRequest } from "../master-data-client.ts";

// FAMA-03 / FAMA-06 (D857, D862): the cursor-paged pick lists the management pages share.
type Page<T> = { items: T[]; nextCursor: string | null };

/**
 * One cursor-paged list; every page stays reachable through `fetchNextPage`. Nothing is read
 * while `enabled` is false.
 */
export function usePages<T>(
  path: string,
  company: string,
  schema: ContractSchema<Page<T>>,
  filter = "",
  enabled = true,
) {
  return useInfiniteQuery({
    queryKey: ["ma-pages", path, company, filter],
    enabled,
    initialPageParam: "",
    queryFn: ({ pageParam, signal }) =>
      masterRequest(
        `${path}?company=${encodeURIComponent(company)}${filter}&limit=100${pageParam ? `&cursor=${encodeURIComponent(pageParam)}` : ""}`,
        schema,
        { signal },
      ),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
}

type Pages<T> = ReturnType<typeof usePages<T>>;

/** Every item loaded so far, in page order. */
export const pageItems = <T>(query: { data?: { pages: Page<T>[] } | undefined }): T[] =>
  query.data?.pages.flatMap((page) => page.items) ?? [];

/** What a list can still do: load its next page, or retry the page that failed. */
export type ListMore = { more?: (() => void) | undefined; failed?: (() => void) | undefined };
export function listMore<T>(query: Pages<T>): ListMore {
  const { data, isError, isFetching, hasNextPage, fetchNextPage, refetch } = query;
  return {
    more: hasNextPage && !isError && !isFetching ? () => void fetchNextPage() : undefined,
    failed: isError && !isFetching ? () => void (data ? fetchNextPage() : refetch()) : undefined,
  };
}

/**
 * The company's months, newest first. Periods come oldest first, so every page is read before
 * the newest month is offered; a failed page stops there and offers a retry.
 */
export function useMonths(company: string) {
  const periods = usePages("/api/v1/periods", company, periodsPageSchema);
  const { hasNextPage, isFetching, isError, fetchNextPage } = periods;
  useEffect(() => {
    if (hasNextPage && !isFetching && !isError) void fetchNextPage();
  }, [hasNextPage, isFetching, isError, fetchNextPage]);
  return {
    monthsLoading: periods.isPending || (hasNextPage && !isError),
    months: pageItems(periods)
      .map((period) => period.month)
      .reverse(),
    monthsFailed: listMore(periods).failed,
  };
}
