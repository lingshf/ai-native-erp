import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  type InventoryCountDto,
  inventoryCountLinePageSchema,
  inventoryCountPageSchema,
  inventoryCountPreviewSchema,
  inventoryCountSchema,
} from "@erp/core/contracts/inventory-counts";
import { inventoryPageSchema } from "@erp/core/contracts/inventory";
import type { ContractSchema } from "@erp/core/contracts/master-data";
import { masterRequest } from "../../master-data-client.ts";
import { LIST_PAGE_SIZE, usePages } from "../use-inventory.ts";

const root = "/api/v1/trade/inventory-counts";
const countPath = (count: string, rest = "") => `${root}/${encodeURIComponent(count)}${rest}`;
export type PostingAction = "approve" | "cancel";

export function useCountList(company: string, status: string) {
  const query = { company, status, limit: LIST_PAGE_SIZE };
  return usePages(["inventory-counts", company, status], root, query, inventoryCountPageSchema);
}

export function useCount(company: string, count: string) {
  return useQuery({
    queryKey: ["inventory-count", company, count],
    refetchOnMount: true,
    queryFn: ({ signal }) =>
      masterRequest(`${countPath(count)}?company=${company}`, inventoryCountSchema, { signal }),
  });
}

export function useCountLines(company: string, count: string, onlyDifferences: boolean) {
  const query = { company, onlyDifferences: String(onlyDifferences), limit: LIST_PAGE_SIZE };
  const key = ["inventory-count", company, count, "lines", onlyDifferences];
  return usePages(key, countPath(count, "/lines"), query, inventoryCountLinePageSchema);
}

/** Every page of a keyset list, read one after another (on-hand stock, a count's lines). */
async function readAll<T>(
  path: string,
  query: Record<string, string>,
  schema: ContractSchema<{ items: T[]; nextCursor: string | null }>,
) {
  const items: T[] = [];
  let cursor: string | null = "";
  while (cursor !== null) {
    const params = new URLSearchParams({ ...query, limit: "500", ...(cursor ? { cursor } : {}) });
    const page = await masterRequest(`${path}?${params}`, schema);
    items.push(...page.items);
    cursor = page.nextCursor;
  }
  return items;
}

export const readOnHand = (company: string, asOf: string) =>
  readAll("/api/v1/trade/inventory", { company, asOf }, inventoryPageSchema);
export const readCountLines = (company: string, count: string) =>
  readAll(countPath(count, "/lines"), { company }, inventoryCountLinePageSchema);

/** What approve or cancel would post on `accountingDate`; off until the request is complete. */
export function useCountPreview(
  company: string,
  count: string,
  action: PostingAction,
  accountingDate: string,
  enabled: boolean,
) {
  const body = postingBody(company, action, accountingDate);
  return useQuery({
    queryKey: ["inventory-count", company, count, action, accountingDate],
    enabled,
    gcTime: 0,
    queryFn: () =>
      masterRequest(countPath(count, `/${action}/preview`), inventoryCountPreviewSchema, {
        method: "POST",
        body,
      }),
  });
}

const postingBody = (company: string, action: PostingAction, accountingDate: string) => ({
  company,
  accountingDate,
  ...(action === "approve" ? { acknowledgeSimulated: true } : {}),
});

type CountWrite =
  | { kind: "submit"; body: object }
  | { kind: "reject"; count: string; reason: string }
  | { kind: PostingAction; count: string; accountingDate: string; fingerprint: string };

function request(company: string, write: CountWrite) {
  const send = (path: string, body: object) =>
    masterRequest(path, inventoryCountSchema, { method: "POST", body });
  if (write.kind === "submit") return send(root, write.body);
  if (write.kind === "reject")
    return send(countPath(write.count, "/reject"), { company, reason: write.reason });
  const { fingerprint, accountingDate } = write;
  return send(countPath(write.count, `/${write.kind}`), {
    ...postingBody(company, write.kind, accountingDate),
    fingerprint,
  });
}

type Done = { onSuccess?: (count: InventoryCountDto) => void; onError?: (error: unknown) => void };

/**
 * Submit, approve, reject or cancel. Success drops the company's cached counts and stock, which
 * a posted or reversed count changes (queries never go stale on their own, see App.tsx).
 */
export function useCountWrite(company: string) {
  const client = useQueryClient();
  const [state, setState] = useState<{ isPending: boolean; error: unknown }>({
    isPending: false,
    error: null,
  });
  const mutate = (write: CountWrite, done: Done = {}) => {
    setState({ isPending: true, error: null });
    request(company, write).then(
      (count) => {
        for (const key of ["inventory-counts", "inventory-count", "inventory", "inventory-detail"])
          void client.invalidateQueries({ queryKey: [key, company] });
        setState({ isPending: false, error: null });
        done.onSuccess?.(count);
      },
      (error: unknown) => {
        setState({ isPending: false, error });
        done.onError?.(error);
      },
    );
  };
  return { ...state, isError: state.error !== null, mutate };
}
