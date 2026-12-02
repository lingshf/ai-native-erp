import { useEffect } from "react";
import { useInfiniteQuery, useMutation } from "@tanstack/react-query";
import {
  type CvpActualsRequestDto,
  type CvpInputsDto,
  cvpActualsResultSchema,
  cvpResultSchema,
} from "@erp/core/contracts/management-accounting";
import {
  accountsPageSchema,
  type ContractSchema,
  periodsPageSchema,
} from "@erp/core/contracts/master-data";
import { tradePageSchema } from "@erp/core/contracts/trade-master";
import { masterRequest } from "../master-data-client.ts";

/** FAMA-03 (D857): the pure CVP calculation; nothing is stored. */
export function useCvpCalculation() {
  return useMutation({
    mutationFn: (inputs: CvpInputsDto) =>
      masterRequest("/api/v1/ma/cvp", cvpResultSchema, { method: "POST", body: inputs }),
  });
}

/** FAMA-03 (D857): one product's month from the books, read only. */
export function useCvpActuals() {
  return useMutation({
    mutationFn: (request: CvpActualsRequestDto) =>
      masterRequest("/api/v1/ma/cvp/actuals", cvpActualsResultSchema, {
        method: "POST",
        body: request,
      }),
  });
}

type Page<T> = { items: T[]; nextCursor: string | null };

/** One cursor-paged list; every page stays reachable through `fetchNextPage`. */
function usePages<T>(path: string, company: string, schema: ContractSchema<Page<T>>) {
  return useInfiniteQuery({
    queryKey: ["cvp", path, company],
    initialPageParam: "",
    queryFn: ({ pageParam, signal }) =>
      masterRequest(
        `${path}?company=${encodeURIComponent(company)}&limit=100${pageParam ? `&cursor=${encodeURIComponent(pageParam)}` : ""}`,
        schema,
        { signal },
      ),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
}

type Pages<T> = ReturnType<typeof usePages<T>>;

/** What a list can still do: load its next page, or retry the page that failed. */
export type ListMore = { more?: (() => void) | undefined; failed?: (() => void) | undefined };
function listMore<T>(query: Pages<T>): ListMore {
  const { data, isError, isFetching, hasNextPage, fetchNextPage, refetch } = query;
  return {
    more: hasNextPage && !isError && !isFetching ? () => void fetchNextPage() : undefined,
    failed: isError && !isFetching ? () => void (data ? fetchNextPage() : refetch()) : undefined,
  };
}

/**
 * The months, stock products and active expense accounts the actuals form offers. Periods come
 * oldest first, so every page is read before the newest month is offered first; products and
 * accounts load more on request. A failed page stops there and offers a retry; what has loaded
 * stays usable.
 */
export function useCvpOptions(company: string) {
  const periods = usePages("/api/v1/periods", company, periodsPageSchema);
  const products = usePages("/api/v1/trade/tradeProduct", company, tradePageSchema);
  const accounts = usePages("/api/v1/accounts", company, accountsPageSchema);
  const { hasNextPage, isFetching, isError, fetchNextPage } = periods;
  useEffect(() => {
    if (hasNextPage && !isFetching && !isError) void fetchNextPage();
  }, [hasNextPage, isFetching, isError, fetchNextPage]);
  const all = <T>(query: { data?: { pages: Page<T>[] } }) =>
    query.data?.pages.flatMap((page) => page.items) ?? [];
  return {
    monthsLoading: periods.isPending || (hasNextPage && !isError),
    months: all(periods)
      .map((period) => period.month)
      .reverse(),
    monthsFailed: listMore(periods).failed,
    products: all(products).filter(
      (item) => item.active && item.kind === "tradeProduct" && item.data.type === "stock",
    ),
    moreProducts: listMore(products),
    accounts: all(accounts).filter((account) => account.active && account.category === "EXPENSE"),
    moreAccounts: listMore(accounts),
  };
}
export type CvpOptions = ReturnType<typeof useCvpOptions>;
