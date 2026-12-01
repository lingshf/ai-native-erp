import type { InfiniteData, QueryClient, QueryKey } from "@tanstack/react-query";
import {
  type FxCurrencyDto,
  type FxRateDto,
  fxCurrencyPageSchema,
  fxCurrencySchema,
  fxRatePageSchema,
  fxRateSchema,
} from "@erp/core/contracts/fx";
import { MasterDataFailure, masterRequest } from "../master-data-client.ts";
import type { RateFilter } from "./fx-address.ts";

// FX-03: the FX-02 endpoints the page calls, their cache keys, and how a failure reads on the page.
const PAGE_SIZE = "100";
const fxPath = (company: string) => `/api/v1/companies/${encodeURIComponent(company)}`;

export const currencyPagesKey = (company: string) => ["fx-currencies", company];
export const currencyKey = (company: string, code: string | null) => ["fx-currency", company, code];
export const ratePagesKey = (company: string, filter: RateFilter) => [
  "fx-rates",
  company,
  filter.type,
  filter.currency,
  filter.from,
];

const search = (values: Record<string, string>) =>
  new URLSearchParams(Object.entries(values).filter(([, value]) => value));

export function fetchCurrencyPage(company: string, cursor: string, signal: AbortSignal) {
  const query = search({ limit: PAGE_SIZE, cursor });
  return masterRequest(`${fxPath(company)}/currencies?${query}`, fxCurrencyPageSchema, { signal });
}

export function fetchCurrency(company: string, code: string, signal: AbortSignal) {
  const path = `${fxPath(company)}/currencies/${encodeURIComponent(code)}`;
  return masterRequest(path, fxCurrencySchema, { signal });
}

/** The highest version of the page's last valid-from day, read once per page. */
export type Latest = { date: string; version: number } | null;
export type RatePage = { items: FxRateDto[]; nextCursor: string | null; latest: Latest };

export async function fetchRatePage(
  company: string,
  filter: RateFilter & { currency: string },
  cursor: string,
  signal: AbortSignal,
): Promise<RatePage> {
  const { type, currency, from } = filter;
  const query = search({ type, currency, from, limit: PAGE_SIZE, cursor });
  const path = `${fxPath(company)}/fx-rates`;
  const page = await masterRequest(`${path}?${query}`, fxRatePageSchema, { signal });
  const last = page.items.at(-1);
  if (!last) return { ...page, latest: null };
  const day = search({ type, currency, date: last.validFrom });
  const effective = await masterRequest(`${path}/effective?${day}`, fxRateSchema, { signal });
  return { ...page, latest: { date: last.validFrom, version: effective.version } };
}

export const postCurrency = (company: string, input: { code: string; scale: number }) =>
  masterRequest(`${fxPath(company)}/currencies`, fxCurrencySchema, { method: "POST", body: input });

export const postDeactivate = (company: string, code: string) =>
  masterRequest(
    `${fxPath(company)}/currencies/${encodeURIComponent(code)}/deactivate`,
    fxCurrencySchema,
    { method: "POST", body: {} },
  );

/** The factor goes out as typed so the server, not the page, judges it (FX-01). */
export type RateInput = Omit<FxRateDto, "version" | "recordedAt" | "factor"> & { factor: number };
export const postRate = (company: string, input: RateInput) =>
  masterRequest(`${fxPath(company)}/fx-rates`, fxRateSchema, { method: "POST", body: input });

/** Drops every page after the first and reads that one again; writes never reload more. */
export function refetchFirstPage(client: QueryClient, key: QueryKey) {
  client.setQueryData<InfiniteData<unknown, string>>(key, (data) =>
    data ? { pages: data.pages.slice(0, 1), pageParams: data.pageParams.slice(0, 1) } : data,
  );
  return client.refetchQueries({ queryKey: key, exact: true });
}

/** Drops the company's register, by-code and rate caches: a returning workspace reads first pages. */
export const forgetCompany = (client: QueryClient, company: string) =>
  client.removeQueries({
    predicate: ({ queryKey: [area, owner] }) => String(area).startsWith("fx-") && owner === company,
  });

/** Seeds the by-code read so choosing a known currency costs no request. */
export const rememberCurrency = (client: QueryClient, company: string, row: FxCurrencyDto) =>
  client.setQueryData(currencyKey(company, row.code), row);

/** What a failed request means on this page (product guidelines: one sentence and a next step). */
export type Problem =
  | { kind: "field"; path: string }
  | { kind: "currencyUnknown" }
  | { kind: "conflict" }
  | { kind: "failed" };

export function problemOf(error: unknown): Problem {
  if (!(error instanceof MasterDataFailure) || error.kind !== "http" || !error.detail)
    return { kind: "failed" };
  const { status, detail } = error;
  if (detail.params.reason === "FX_CURRENCY_UNKNOWN") return { kind: "currencyUnknown" };
  if (status === 409) return { kind: "conflict" };
  const path = detail.fieldErrors[0]?.path;
  return status === 400 && path ? { kind: "field", path } : { kind: "failed" };
}

export const isNotFound = (error: unknown) =>
  error instanceof MasterDataFailure && error.status === 404;
