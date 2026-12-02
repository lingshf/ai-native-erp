// FX-08c page tests: a stateful stand-in for the FX-02/FX-07 endpoints; every request is recorded.
import { vi } from "vitest";
import type { AccountDto } from "@erp/core/contracts";
import type { FxAccountCurrencyDto, FxSettingsDto } from "@erp/core/contracts/fx";
import type { Run } from "../src/fx-revaluation/revaluation-api.ts";
import { second } from "./fx-rates-fixtures.ts";
import { company, response } from "./trade-orders-fixtures.ts";

const recordedAt = "2026-07-01T08:00:00.000Z";
export const fingerprint = "a".repeat(64);
export const cancelFingerprint = "b".repeat(64);
const account = (code: string, fields: Partial<AccountDto>): AccountDto => ({
  code,
  name: `Account ${code}`,
  category: "ASSET",
  reportGroup: "cash",
  normalSide: "DEBIT",
  purpose: "general",
  controlModule: null,
  contraOf: null,
  manualAllowed: true,
  active: true,
  revision: 1,
  builtin: false,
  ...fields,
});
const pnl = { reportGroup: "otherRevenue", normalSide: "CREDIT" } as const;
const accounts = [
  account("1002", {}),
  account("1199", {}),
  account("1122", { controlModule: "AR", purpose: "control", reportGroup: "receivables" }),
  account("6061", { ...pnl, category: "REVENUE" }),
  account("6062", { ...pnl, category: "REVENUE" }),
  account("6603", { category: "EXPENSE", reportGroup: "otherExpense" }),
  account("6604", { category: "EXPENSE", reportGroup: "otherExpense" }),
];

export const settings = (revision: number, effectiveFrom: string): FxSettingsDto => ({
  realizedGain: "6061",
  realizedLoss: "6603",
  unrealizedGain: "6062",
  unrealizedLoss: "6604",
  effectiveFrom,
  revision,
  recordedAt,
});
export const cash = (account: string, currency = "USD"): FxAccountCurrencyDto => ({
  account,
  currency,
  recordedAt,
});
export const run = (n: number, fields: Partial<Run> = {}): Run => ({
  runId: `R-${n}`,
  scope: "items",
  revaluationDate: "2026-06-30",
  accountingDate: "2026-06-30",
  boundarySequence: n,
  cancels: null,
  settingsRevision: 1,
  recordedAt,
  cancelledBy: null,
  journalIds: [`J-${n}`],
  ...fields,
});
const line = (index: number) => ({
  objectKind: "item" as const,
  objectId: `IT-${String(index).padStart(3, "0")}`,
  currency: "USD",
  balanceTxnMinor: 10000,
  validFrom: "2026-06-30",
  version: 1,
  rateE8: 91000000,
  factor: 1,
  targetAccMinor: 9100,
  beforeAccMinor: 9000,
  deltaAccMinor: 100,
});
const lines = (count: number) => Array.from({ length: count }, (_, index) => line(index + 1));

/** What the server holds for DEFAULT; tests set it up before rendering and may change it later. */
export const world = {
  settings: [] as FxSettingsDto[],
  /** `effective` answers 500 or fails on the network while set (c2a iii). */
  effectiveFails: null as "500" | "network" | null,
  cash: [] as FxAccountCurrencyDto[],
  runs: [] as Run[],
  /** Objects an `items` preview finds; a run has as many lines. */
  objectCount: 3,
  /** The reason a cancel preview is refused with, if any. */
  cancelRefusal: null as string | null,
  /** Requests whose path and query match answer 500 while set. */
  failing: null as RegExp | null,
  /** While set, cancel previews answer only once it resolves (a slow server). */
  cancelPreviewHeld: null as Promise<void> | null,
};
export type Request = { method: string; url: URL; body: unknown };

const problem = (status: number, code: string, reason?: string, path?: string) =>
  response(
    {
      code,
      messageKey: "api.error.internal",
      params: reason ? { reason } : {},
      fieldErrors: path ? [{ path, messageKey: "api.error.fx.format" }] : [],
      requestId: "00000000-0000-4000-8000-000000000001",
      retryable: false,
    },
    status,
  );
const page = (items: unknown[], nextCursor: string | null) => response({ items, nextCursor });

function slice<T>(rows: T[], cursorOf: (row: T) => string, query: URLSearchParams) {
  const cursor = query.get("cursor");
  const size = Number(query.get("limit") ?? 100);
  const start = cursor ? rows.findIndex((row) => cursorOf(row) === cursor) + 1 : 0;
  const items = rows.slice(start, start + size);
  return page(items, start + size < rows.length ? cursorOf(items.at(-1) as T) : null);
}

function effective(date: string) {
  if (world.effectiveFails === "500") return problem(500, "INTERNAL");
  const found = world.settings.filter((row) => row.effectiveFrom <= date).at(-1);
  return found ? response(found) : problem(404, "NOT_FOUND", "FX_POLICY_MISSING");
}

function saveSettings(input: FxSettingsDto) {
  const latest = world.settings.at(-1);
  if (latest && input.effectiveFrom <= latest.effectiveFrom)
    return problem(409, "CONFLICT", "FX_SETTINGS_BACKDATED", "effectiveFrom");
  world.settings.push({ ...input, revision: world.settings.length + 1, recordedAt });
  return response(world.settings.at(-1), 201);
}

function registerCash(input: FxAccountCurrencyDto) {
  if (input.currency === "CNY")
    return problem(400, "INVALID_REQUEST", "FX_CASH_CURRENCY", "cashAccount");
  if (world.cash.some((row) => row.account === input.account)) return problem(409, "CONFLICT");
  world.cash.push(cash(input.account, input.currency));
  world.cash.sort((a, b) => a.account.localeCompare(b.account));
  return response(
    world.cash.find((row) => row.account === input.account),
    201,
  );
}

function preview(body: { scope: string }) {
  const count = body.scope === "gl" ? 0 : world.objectCount;
  const summary = {
    objectCount: count,
    gainMinor: 12345,
    lossMinor: 2000,
    journals: [{ lines: 4 }],
  };
  return response({
    empty: count === 0,
    summary: { ...summary, rates: [], settingsRevision: 1 },
    objects: lines(Math.min(count, 100)),
    objectCount: count,
    fingerprint,
  });
}

function confirm(body: { scope: Run["scope"]; revaluationDate: string; fingerprint: string }) {
  if (body.fingerprint !== fingerprint) return problem(409, "CONFLICT", "FX_RATE_STALE");
  const next = run(world.runs.length + 1, {
    scope: body.scope,
    revaluationDate: body.revaluationDate,
  });
  world.runs.unshift(next);
  const summary = { objectCount: 3, gainMinor: 12345, lossMinor: 2000, journals: [{ lines: 4 }] };
  return response(
    {
      runId: next.runId,
      boundarySequence: 1,
      journalIds: next.journalIds,
      summary: { ...summary, rates: [], settingsRevision: 1 },
    },
    201,
  );
}

function cancel(runId: string, action: string | undefined, body: { accountingDate: string }) {
  const summary = { cancels: runId, unrealizedCount: 3, journals: [{ lines: 4 }] };
  if (action === "preview") {
    if (world.cancelRefusal) return problem(409, "CONFLICT", world.cancelRefusal);
    return response({ summary, fingerprint: cancelFingerprint });
  }
  const next = run(world.runs.length + 1, { cancels: runId, accountingDate: body.accountingDate });
  world.runs = world.runs.map((row) =>
    row.runId === runId ? { ...row, cancelledBy: next.runId } : row,
  );
  world.runs.unshift(next);
  return response(
    { runId: next.runId, boundarySequence: 2, journalIds: next.journalIds, summary },
    201,
  );
}

function answer({ method, url, body }: Request) {
  const { pathname, searchParams: query } = url;
  if (world.failing?.test(pathname + url.search)) return problem(500, "INTERNAL");
  if (pathname === "/api/v1/companies") return page([company, second], null);
  if (pathname === "/api/v1/accounts") return page(accounts, null);
  const [, , , , owner, area, id, sub, action] = pathname.split("/");
  if (owner !== company.code)
    return area === "fx-settings" ? problem(404, "NOT_FOUND", "FX_POLICY_MISSING") : page([], null);
  if (area === "currencies") return response({ code: id, scale: 2, active: true, recordedAt });
  if (area === "fx-settings")
    return method === "POST"
      ? saveSettings(body as FxSettingsDto)
      : effective(query.get("date") ?? "");
  if (area === "account-currencies")
    return method === "POST"
      ? registerCash(body as FxAccountCurrencyDto)
      : slice(world.cash, (row) => row.account, query);
  if (id === "preview") return preview(body as { scope: string });
  if (sub === "lines") return slice(lines(world.objectCount), (row) => row.objectId, query);
  if (sub === "cancel") return cancel(id ?? "", action, body as { accountingDate: string });
  return method === "POST"
    ? confirm(body as Parameters<typeof confirm>[0])
    : slice(world.runs, (row) => row.runId, query);
}

/** Stubs `fetch` with the world above and returns the requests it received. */
export function serve() {
  const requests: Request[] = [];
  vi.stubGlobal("fetch", (input: string, init?: RequestInit) => {
    const method = init?.method ?? "GET";
    const url = new URL(input, "http://localhost");
    const body = typeof init?.body === "string" ? JSON.parse(init.body) : undefined;
    requests.push({ method, url, body });
    if (world.effectiveFails === "network" && url.pathname.endsWith("/effective"))
      return Promise.reject(new TypeError("Failed to fetch"));
    const held = url.pathname.endsWith("/cancel/preview") && world.cancelPreviewHeld;
    return Promise.resolve(held || undefined).then(() => answer({ method, url, body }));
  });
  return requests;
}

/** Revision 1 in effect since 2000, no cash accounts, no runs. */
export function reset() {
  world.settings = [settings(1, "2000-01-01")];
  world.effectiveFails = null;
  world.cash = [];
  world.runs = [];
  world.objectCount = 3;
  world.cancelRefusal = null;
  world.failing = null;
  world.cancelPreviewHeld = null;
}
