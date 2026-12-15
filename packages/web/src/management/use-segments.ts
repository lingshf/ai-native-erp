import { useMutation, useQuery } from "@tanstack/react-query";
import { dimensionPageSchema } from "@erp/core/contracts/dimensions";
import { journalDraftSchema } from "@erp/core/contracts/journals";
import {
  type AllocationRequestDto,
  type SegmentsQueryDto,
  segmentsSchema,
} from "@erp/core/contracts/management-segments";
import { accountsPageSchema } from "@erp/core/contracts/master-data";
import { masterRequest } from "../master-data-client.ts";
import { listMore, pageItems, useMonths, usePages } from "./use-pages.ts";

/**
 * FAMA-06 (D862): the months, dimensions and active expense accounts the page offers. Dimensions
 * and accounts load more on request; what has loaded stays usable when a page fails.
 */
export function useSegmentOptions(company: string) {
  const dimensions = usePages(
    "/api/v1/dimensions",
    company,
    dimensionPageSchema,
    "&kind=dimension",
  );
  const accounts = usePages("/api/v1/accounts", company, accountsPageSchema);
  return {
    ...useMonths(company),
    dimensionsLoading: dimensions.isPending,
    dimensions: pageItems(dimensions).flatMap((item) =>
      item.kind === "dimension" ? [{ code: item.code, name: item.name }] : [],
    ),
    moreDimensions: listMore(dimensions),
    accounts: pageItems(accounts).filter(
      (account) => account.active && account.category === "EXPENSE",
    ),
    moreAccounts: listMore(accounts),
  };
}
export type SegmentOptions = ReturnType<typeof useSegmentOptions>;

/**
 * The departmental P&L; read again whenever the page shows it or returns to a month already read,
 * so new postings appear (the app-wide `staleTime: Infinity` would keep the first answer).
 */
export function useSegments(query: SegmentsQueryDto | null) {
  return useQuery({
    queryKey: ["ma-segments", query],
    meta: { company: query?.company },
    enabled: query !== null,
    staleTime: 0,
    queryFn: ({ signal }) => {
      const { company, month, dimension } = query as SegmentsQueryDto;
      const search = new URLSearchParams({ company, month, dimension });
      return masterRequest(`/api/v1/ma/segments?${search}`, segmentsSchema, { signal });
    },
  });
}

/** An unsaved allocation journal candidate; nothing is written. */
export function useAllocation() {
  return useMutation({
    mutationFn: (request: AllocationRequestDto) =>
      masterRequest("/api/v1/ma/allocation", journalDraftSchema, {
        method: "POST",
        body: request,
      }),
  });
}
