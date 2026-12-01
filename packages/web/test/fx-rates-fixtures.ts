// FX-03 page tests: a stateful stand-in for the FX-02 endpoints; every request is recorded.
import { vi } from "vitest";
import type { FxCurrencyDto, FxRateDto } from "@erp/core/contracts";
import { company, response } from "./trade-orders-fixtures.ts";

export const second = { ...company, code: "SECOND", name: "Second", currency: "USD" };
const recordedAt = "2026-07-01T08:00:00.000Z";
export const currency = (code: string, active = true): FxCurrencyDto => ({
  code,
  scale: 2,
  active,
  recordedAt,
});
export const rate = (validFrom: string, version: number, value = "0.91000000"): FxRateDto => ({
  type: "spot",
  currency: "USD",
  validFrom,
  version,
  rate: value,
  factor: 1,
  note: "",
  recordedAt,
});

/** What the server holds; tests set it up before rendering and may change it later. */
export const world = {
  currencies: new Map<string, FxCurrencyDto[]>(),
  rates: [] as FxRateDto[],
  /** Register page size; AC 2a uses 2, whatever `limit` the page asks for. */
  currencyPage: 100,
  /** Paths (method + pathname) that answer 500 once. */
  failOnce: new Set<string>(),
  /** While set, by-code reads wait for it (AC 2a: the page before the answer). */
  hold: null as Promise<unknown> | null,
  /** While set, writes (POST) wait for it: an answer arriving after the user moved on. */
  holdWrites: null as Promise<unknown> | null,
};
export type Request = { method: string; url: URL; body: unknown };

const problem = (status: number, code: string, path?: string, reason?: string) =>
  response(
    {
      code,
      messageKey: "api.error.internal",
      params: reason ? { reason } : {},
      fieldErrors: path ? [{ path, messageKey: "api.error.invalid" }] : [],
      requestId: "00000000-0000-4000-8000-000000000001",
      retryable: false,
    },
    status,
  );
const page = (items: unknown[], nextCursor: string | null) => response({ items, nextCursor });

function slice<T>(rows: T[], cursorOf: (row: T) => string, cursor: string | null, size: number) {
  const start = cursor ? rows.findIndex((row) => cursorOf(row) === cursor) + 1 : 0;
  const items = rows.slice(start, start + size);
  const more = start + size < rows.length;
  return page(items, more ? cursorOf(items.at(-1) as T) : null);
}

const registerOf = (code: string) => {
  const rows = world.currencies.get(code) ?? [];
  world.currencies.set(code, rows);
  return rows;
};
const rateKey = (row: FxRateDto) => `${row.validFrom}.${row.version}`;
const byDay = (a: FxRateDto, b: FxRateDto) =>
  a.validFrom.localeCompare(b.validFrom) || a.version - b.version;

function listRates(query: URLSearchParams) {
  const matches = world.rates
    .filter((row) => row.type === query.get("type") && row.currency === query.get("currency"))
    .filter((row) => row.validFrom >= (query.get("from") ?? ""))
    .sort(byDay);
  return slice(matches, rateKey, query.get("cursor"), Number(query.get("limit")));
}

function effective(query: URLSearchParams) {
  const found = world.rates
    .filter((row) => row.type === query.get("type") && row.currency === query.get("currency"))
    .filter((row) => row.validFrom <= (query.get("date") ?? ""))
    .sort(byDay)
    .at(-1);
  return found ? response(found) : problem(404, "NOT_FOUND");
}

function addRate(company: string, input: FxRateDto) {
  const known = registerOf(company).find((row) => row.code === input.currency);
  if (!known?.active) return problem(400, "INVALID_REQUEST", "currency", "FX_CURRENCY_UNKNOWN");
  if (!/^\d+(\.\d{1,8})?$/u.test(input.rate)) return problem(400, "INVALID_REQUEST", "rate");
  if (![1, 10, 100, 1000, 10000].includes(input.factor))
    return problem(400, "INVALID_REQUEST", "factor");
  const [whole, part = ""] = input.rate.split(".");
  const same = world.rates.filter(
    (row) =>
      row.type === input.type &&
      row.currency === input.currency &&
      row.validFrom === input.validFrom,
  );
  const saved = { ...input, rate: `${whole}.${part.padEnd(8, "0")}`, recordedAt };
  world.rates.push({ ...saved, version: same.length + 1 });
  return response(world.rates.at(-1), 201);
}

function addCurrency(company: string, input: { code: string; scale: number }) {
  const rows = registerOf(company);
  if (rows.some((row) => row.code === input.code)) return problem(409, "CONFLICT");
  rows.push({ ...currency(input.code), scale: input.scale });
  rows.sort((a, b) => a.code.localeCompare(b.code));
  return response(
    rows.find((row) => row.code === input.code),
    201,
  );
}

function deactivate(company: string, code: string) {
  const rows = registerOf(company);
  const index = rows.findIndex((row) => row.code === code);
  rows[index] = { ...(rows[index] as FxCurrencyDto), active: false };
  return response(rows[index]);
}

function answer({ method, url, body }: Request) {
  const [, , , , owner = "", area, code, action] = url.pathname.split("/");
  if (url.pathname === "/api/v1/companies") return page([company, second], null);
  const register = registerOf(owner);
  if (area === "currencies" && method === "POST")
    return action ? deactivate(owner, code ?? "") : addCurrency(owner, body as FxCurrencyDto);
  if (area === "currencies" && code) {
    const row = register.find((item) => item.code === code);
    return row ? response(row) : problem(404, "NOT_FOUND");
  }
  if (area === "currencies")
    return slice(register, (row) => row.code, url.searchParams.get("cursor"), world.currencyPage);
  if (method === "POST") return addRate(owner, body as FxRateDto);
  return code === "effective" ? effective(url.searchParams) : listRates(url.searchParams);
}

/** Stubs `fetch` with the world above and returns the requests it received. */
export function serve() {
  const requests: Request[] = [];
  vi.stubGlobal("fetch", (input: string, init?: RequestInit) => {
    const method = init?.method ?? "GET";
    const url = new URL(input, "http://localhost");
    const body = typeof init?.body === "string" ? JSON.parse(init.body) : undefined;
    requests.push({ method, url, body });
    const key = `${method} ${url.pathname}`;
    if (world.failOnce.delete(key)) return Promise.resolve(problem(500, "INTERNAL"));
    const byCode = /\/currencies\/[A-Z]{3}$/u.test(url.pathname) && method === "GET";
    const held = byCode ? world.hold : method === "POST" ? world.holdWrites : null;
    return (held ?? Promise.resolve()).then(() => answer({ method, url, body }));
  });
  return requests;
}

/** Resets the world to one company whose register holds `codes` (CNY is its accounting currency). */
export function reset(codes: FxCurrencyDto[] = []) {
  world.currencies = new Map([
    ["DEFAULT", [currency("CNY"), ...codes]],
    ["SECOND", [currency("USD")]],
  ]);
  world.currencies.get("DEFAULT")?.sort((a, b) => a.code.localeCompare(b.code));
  world.rates = [];
  world.currencyPage = 100;
  world.failOnce = new Set();
  world.hold = null;
  world.holdWrites = null;
}
