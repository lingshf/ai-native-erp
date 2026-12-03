import { useState } from "react";
import { useInfiniteQuery, useMutation } from "@tanstack/react-query";
import { accountsPageSchema } from "@erp/core/contracts/master-data";
import { type VarianceRequestDto, varianceResultSchema } from "@erp/core/contracts/variance";
import { masterRequest } from "../master-data-client.ts";
import type { AccountOptions } from "./variance-account-field.tsx";

/** FAMA-07 (D863): the variances, and with accounts the checked entry; nothing is stored. */
export function useVarianceCalculation() {
  return useMutation({
    mutationFn: (request: VarianceRequestDto) =>
      masterRequest("/api/v1/ma/variance", varianceResultSchema, { method: "POST", body: request }),
  });
}

/**
 * The company's accounts in pages of 100, read only after an account field is first focused and
 * then page by page as the fields ask (PG-05). Only active accounts that allow manual entries can
 * take a line of the entry. Not built on use-pages.ts: sharing it would split the chunk the Cvp
 * and Segments routes load.
 */
export function useVarianceAccounts(company: string) {
  const [opened, setOpened] = useState(false);
  const query = useInfiniteQuery({
    queryKey: ["variance", "accounts", company],
    enabled: opened,
    initialPageParam: "",
    queryFn: ({ pageParam, signal }) =>
      masterRequest(
        `/api/v1/accounts?company=${encodeURIComponent(company)}&limit=100${pageParam ? `&cursor=${encodeURIComponent(pageParam)}` : ""}`,
        accountsPageSchema,
        { signal },
      ),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
  const { data, isError, isFetching, hasNextPage, fetchNextPage, refetch } = query;
  const options: AccountOptions = {
    accounts: (data?.pages.flatMap((page) => page.items) ?? []).filter(
      (account) => account.active && account.manualAllowed,
    ),
    open: () => setOpened(true),
    hasMore: hasNextPage && !isError,
    more: () => void (isFetching || fetchNextPage()),
    searching: isFetching,
  };
  const failed =
    isError && !isFetching ? () => void (data ? fetchNextPage() : refetch()) : undefined;
  return { options, failed };
}
