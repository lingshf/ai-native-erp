import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import {
  type ContractSchema,
  companiesPageSchema,
  inventoryBalanceSchema,
  inventoryLayerPageSchema,
  inventoryMovementPageSchema,
  inventoryPageSchema,
} from "@erp/core/contracts";
import { masterRequest } from "../master-data-client.ts";
import type { InventoryFilter } from "./inventory-link.ts";

const COMPANY_PAGE_SIZE = "100";
export const LIST_PAGE_SIZE = "100";
export const DETAIL_PAGE_SIZE = "50";
const root = "/api/v1/trade/inventory";
type Page<T> = { items: T[]; nextCursor: string | null };

/** Every page of `path` (keyset, `cursor` from the previous page) and their items in load order. */
function usePages<T>(
  key: readonly unknown[],
  path: string,
  query: object,
  schema: ContractSchema<Page<T>>,
) {
  const pages = useInfiniteQuery({
    queryKey: key,
    initialPageParam: "",
    refetchOnMount: true,
    queryFn: ({ pageParam, signal }) => {
      const params = new URLSearchParams(Object.entries(query).filter(([, value]) => value));
      if (pageParam) params.set("cursor", pageParam);
      return masterRequest(`${path}?${params}`, schema, { signal });
    },
    getNextPageParam: (page: Page<T>) => page.nextCursor ?? undefined,
  });
  const rows = pages.data?.pages.flatMap((page) => page.items) ?? [];
  return { pages, rows };
}

const productPath = (product: string) => `${root}/${encodeURIComponent(product)}`;

export const useCompanies = () =>
  usePages(["companies"], "/api/v1/companies", { limit: COMPANY_PAGE_SIZE }, companiesPageSchema);

export function useInventoryRows(company: string, filter: InventoryFilter) {
  const query = { company, limit: LIST_PAGE_SIZE, ...filter };
  return usePages(["inventory", company, filter], root, query, inventoryPageSchema);
}

export function useInventoryMovements(company: string, product: string, asOf: string) {
  const query = { company, limit: DETAIL_PAGE_SIZE, asOf };
  const key = ["inventory-movements", company, product, asOf];
  return usePages(key, `${productPath(product)}/movements`, query, inventoryMovementPageSchema);
}

export function useInventoryLayers(company: string, product: string) {
  const query = { company, limit: DETAIL_PAGE_SIZE };
  const key = ["inventory-layers", company, product];
  return usePages(key, `${productPath(product)}/layers`, query, inventoryLayerPageSchema);
}

export function useInventoryBalance(company: string, product: string, asOf: string) {
  return useQuery({
    queryKey: ["inventory-balance", company, product, asOf],
    queryFn: ({ signal }) => {
      const params = new URLSearchParams({ company, ...(asOf ? { asOf } : {}) });
      return masterRequest(`${productPath(product)}?${params}`, inventoryBalanceSchema, { signal });
    },
  });
}
