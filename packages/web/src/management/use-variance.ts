import { useEffect } from "react";
import { useInfiniteQuery, useMutation } from "@tanstack/react-query";
import { accountsPageSchema } from "@erp/core/contracts/master-data";
import { type VarianceRequestDto, varianceResultSchema } from "@erp/core/contracts/variance";
import { masterRequest } from "../master-data-client.ts";

/** FAMA-07 (D863): the variances, and with accounts the checked entry; nothing is stored. */
export function useVarianceCalculation() {
  return useMutation({
    mutationFn: (request: VarianceRequestDto) =>
      masterRequest("/api/v1/ma/variance", varianceResultSchema, { method: "POST", body: request }),
  });
}

/**
 * Every page of the company's accounts, read one after another; only active accounts that allow
 * manual entries can take a line of the entry.
 */
export function useVarianceAccounts(company: string) {
  const query = useInfiniteQuery({
    queryKey: ["variance", "accounts", company],
    initialPageParam: "",
    queryFn: ({ pageParam, signal }) =>
      masterRequest(
        `/api/v1/accounts?company=${encodeURIComponent(company)}&limit=100${pageParam ? `&cursor=${encodeURIComponent(pageParam)}` : ""}`,
        accountsPageSchema,
        { signal },
      ),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
  const { hasNextPage, isFetching, isError, fetchNextPage } = query;
  useEffect(() => {
    if (hasNextPage && !isFetching && !isError) void fetchNextPage();
  }, [hasNextPage, isFetching, isError, fetchNextPage]);
  return {
    accounts: (query.data?.pages.flatMap((page) => page.items) ?? []).filter(
      (account) => account.active && account.manualAllowed,
    ),
    failed: isError,
  };
}
