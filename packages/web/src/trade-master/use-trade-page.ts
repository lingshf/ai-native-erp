import type { CompanyDto } from "@erp/core/contracts/master-data";
import { tradePageSchema } from "@erp/core/contracts/trade-master";
import { type InfiniteData, useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { masterRequest } from "../master-data-client.ts";
import type { TradeKind } from "./trade-master-types.ts";

function listUrl(company: string, kind: TradeKind, search: string, cursor: string) {
  const term = search.trim() ? `&search=${encodeURIComponent(search.trim())}` : "";
  const after = cursor ? `&cursor=${encodeURIComponent(cursor)}` : "";
  return `/api/v1/trade/${kind}?company=${encodeURIComponent(company)}&limit=100${term}${after}`;
}

/**
 * One kind's rows, loaded a page of 100 at a time. TLIST-02's refresh re-reads page one only;
 * AI-31 (D1167 ④) keeps it on screen meanwhile, so an open ✦ panel whose row is still listed
 * stays and is not resent.
 */
export function useTradePage(company: CompanyDto, kind: TradeKind, search: string) {
  const client = useQueryClient();
  const queryKey = ["trade", company.code, kind, search];
  const page = useInfiniteQuery({
    queryKey,
    initialPageParam: "",
    refetchOnMount: true,
    queryFn: ({ pageParam, signal }) =>
      masterRequest(listUrl(company.code, kind, search, pageParam), tradePageSchema, { signal }),
    getNextPageParam: (value) => value.nextCursor ?? undefined,
  });
  const refresh = () => {
    client.setQueryData<InfiniteData<unknown>>(
      queryKey,
      (data) => data && { pages: data.pages.slice(0, 1), pageParams: data.pageParams.slice(0, 1) },
    );
    void client.refetchQueries({ queryKey, exact: true });
  };
  const rows = page.data?.pages.flatMap((value) => value.items) ?? [];
  return { page, rows, refresh };
}
