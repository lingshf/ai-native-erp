import {
  type InfiniteData,
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { FxCurrencyDto } from "@erp/core/contracts/fx";
import {
  currencyKey,
  currencyPagesKey,
  fetchCurrency,
  fetchCurrencyPage,
  isNotFound,
  refetchFirstPage,
  rememberCurrency,
} from "./fx-api.ts";
import { isCurrencyCode } from "./fx-address.ts";

type CurrencyPage = { items: FxCurrencyDto[]; nextCursor: string | null };

/** The register, one page of 100 at a time; the next page only on request (AC 2a). */
export function useCurrencies(company: string) {
  const client = useQueryClient();
  const key = currencyPagesKey(company);
  const pages = useInfiniteQuery({
    queryKey: key,
    initialPageParam: "",
    queryFn: ({ pageParam, signal }) => fetchCurrencyPage(company, pageParam, signal),
    getNextPageParam: (page: CurrencyPage) => page.nextCursor ?? undefined,
  });
  const rows = pages.data?.pages.flatMap((page) => page.items) ?? [];
  /** Shows `row` as the server returned it in every loaded page and the by-code read. */
  const patch = (row: FxCurrencyDto) => {
    client.setQueryData<InfiniteData<CurrencyPage, string>>(
      key,
      (data) =>
        data && {
          ...data,
          pages: data.pages.map((page) => ({
            ...page,
            items: page.items.map((item) => (item.code === row.code ? row : item)),
          })),
        },
    );
    rememberCurrency(client, company, row);
  };
  return {
    pages,
    rows,
    first: pages.data?.pages[0],
    patch,
    reload: () => refetchFirstPage(client, key),
  };
}

export type Check = "none" | "pending" | "valid" | "invalid" | "failed";

/** Judges the address currency with one by-code read, beside the first register page (AC 2a). */
export function useAddressCheck(company: string, accounting: string, code: string | null) {
  const wellFormed = code !== null && isCurrencyCode(code);
  const read = useQuery({
    queryKey: currencyKey(company, code),
    enabled: wellFormed,
    queryFn: ({ signal }) => fetchCurrency(company, code ?? "", signal),
  });
  return { check: judge(code, wellFormed, read, accounting), retry: () => void read.refetch() };
}

type Read = { error: unknown; data?: FxCurrencyDto | undefined };
function judge(code: string | null, wellFormed: boolean, read: Read, accounting: string): Check {
  if (code === null) return "none";
  if (!wellFormed || isNotFound(read.error)) return "invalid";
  if (read.error) return "failed";
  if (!read.data) return "pending";
  return read.data.active && read.data.code !== accounting ? "valid" : "invalid";
}

/** The first active foreign currency of the first page: the default when none is chosen. */
export const defaultOf = (first: CurrencyPage | undefined, accounting: string) =>
  first?.items.find((row) => row.active && row.code !== accounting);
