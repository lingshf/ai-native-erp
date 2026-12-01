// TAX-04 page tests: a stateful stand-in for the TAX-03 endpoints; every request is recorded.
import { vi } from "vitest";
import type { AccountDto, TaxEventDto, TaxStatementPreviewDto } from "@erp/core/contracts";
import { company, response } from "./trade-orders-fixtures.ts";

const recordedAt = "2026-10-01T08:00:00.000Z";
const fingerprint = "a".repeat(64);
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
export const accounts = [
  account("1002", {}),
  account("2170", {
    category: "LIABILITY",
    reportGroup: "taxLiabilities",
    normalSide: "CREDIT",
    purpose: "control",
    controlModule: "TAX",
  }),
];

export const event = (sequence: number, fields: Partial<TaxEventDto> = {}): TaxEventDto => ({
  sequence,
  eventId: `TS-${String(sequence).padStart(6, "0")}`,
  kind: "statement",
  cancels: null,
  taxPeriod: "2026-09",
  accountingDate: "2026-09-30",
  amountMinor: 1300,
  settlementAccount: "2170",
  journalId: `00000000-0000-4000-8000-${String(sequence).padStart(12, "0")}`,
  settingsRevision: 1,
  recordedAt,
  cancelledBy: null,
  ...fields,
});

export const preview = (
  taxPeriod: string,
  status: "ready" | "unchanged" = "ready",
): TaxStatementPreviewDto => ({
  status,
  taxPeriod,
  accountingDate: `${taxPeriod}-30`,
  taxDate: `${taxPeriod}-30`,
  groups:
    status === "ready"
      ? [
          {
            groupNo: 1,
            account: "2221",
            dimensions: {},
            netMinor: 1300,
            journalLineNo: 1,
            detailCount: 2,
          },
        ]
      : [],
  lines: [],
  inputMinor: 700,
  outputMinor: 2000,
  amountMinor: status === "ready" ? 1300 : 0,
  creditOffsetMinor: 0,
  payableAfterMinor: status === "ready" ? 1300 : 0,
  earlierPeriods: [],
  legacy: { count: 0, netMinor: 0 },
  fingerprint,
});

const settings = {
  revision: 1,
  boundarySequence: 0,
  settlementAccount: "2170",
  paymentAccount: "1002",
  recordedAt,
};

/** What the server holds; tests set it up before rendering and may change it later. */
export const world = {
  settings: settings as typeof settings | null,
  payableMinor: 0,
  /** Newest first. */
  events: [] as TaxEventDto[],
  previewStatus: "ready" as "ready" | "unchanged",
  /** Paths (method + pathname) that answer 500 once. */
  failOnce: new Set<string>(),
  /** Paths that answer 409 with this rule reason (tax design §4). */
  rejects: new Map<string, string>(),
  /** Tax paths (such as `payments/preview`) whose answer waits for the promise: a late answer. */
  holds: new Map<string, Promise<unknown>>(),
  /** Tax paths that are recorded but whose answer is lost once (500). */
  loseOnce: new Set<string>(),
};
/** Recorded events by idempotency key: sending a confirm again records nothing new (tax design §4). */
const remembered = new Map<unknown, TaxEventDto>();
export type Request = { method: string; url: URL; body: Record<string, unknown> | undefined };

const problem = (status: number, code: string, params: Record<string, string> = {}) =>
  response(
    {
      code,
      messageKey: "api.error.internal",
      params,
      fieldErrors: [],
      requestId: "00000000-0000-4000-8000-000000000001",
      retryable: false,
    },
    status,
  );
const page = (items: unknown[]) => response({ items, nextCursor: null });
const position = () =>
  response({ payableMinor: world.payableMinor, credits: [], lastEvent: world.events[0] ?? null });
const reconciliation = {
  taxAccounts: [],
  settlementAccounts: [],
  accounts: [],
  positionDifferenceMinor: 0,
  positionHolds: true,
  balanced: true,
};

function record(kind: TaxEventDto["kind"], body: Record<string, unknown>) {
  const earlier = remembered.get(body.idempotencyKey);
  if (earlier) return response({ status: "recorded", event: earlier });
  const sequence = (world.events[0]?.sequence ?? 0) + 1;
  const added = event(sequence, {
    kind,
    eventId: `T${kind === "cancel" ? "C" : kind === "payment" ? "P" : "S"}-${String(sequence).padStart(6, "0")}`,
    accountingDate: String(body.accountingDate),
    amountMinor: Number(body.amountMinor ?? 1300),
  });
  world.events.unshift(added);
  remembered.set(body.idempotencyKey, added);
  return response({ status: "recorded", event: added });
}

function write(path: string, body: Record<string, unknown>) {
  if (path === "settings") {
    const { settlementAccount, paymentAccount } = body as typeof settings;
    world.settings = { ...settings, settlementAccount, paymentAccount, revision: 2 };
    return response(world.settings);
  }
  if (path === "preview") return response(preview(String(body.taxPeriod), world.previewStatus));
  if (path === "confirm") return record("statement", body);
  if (path === "payments/preview")
    return response({
      status: "ready",
      accountingDate: body.accountingDate,
      amountMinor: body.amountMinor,
      lines: [],
      payableMinor: world.payableMinor,
      fingerprint,
    });
  if (path === "payments/confirm") return record("payment", body);
  const target = world.events.find((row) => path.includes(row.eventId)) as TaxEventDto;
  if (path.endsWith("cancel/preview"))
    return response({
      status: "ready",
      accountingDate: body.accountingDate,
      taxDate: body.accountingDate,
      target,
      fingerprint,
    });
  target.cancelledBy = "TC-000099";
  return record("cancel", body);
}

function answer({ method, url, body }: Request) {
  if (url.pathname === "/api/v1/companies") return page([company]);
  if (url.pathname === "/api/v1/accounts") return page(accounts);
  const path = url.pathname.replace("/api/v1/tax-settlements/", "");
  const reason = world.rejects.get(path);
  if (reason) return problem(409, "CONFLICT", { reason });
  if (method === "POST") {
    const written = write(path, body ?? {});
    return world.loseOnce.delete(path) ? problem(500, "INTERNAL") : written;
  }
  if (path === "settings") return response({ settings: world.settings });
  if (path === "position") return position();
  if (path === "reconciliation") return response(reconciliation);
  return page(world.events);
}

/** Stubs `fetch` with the world above and returns the requests it received. */
export function serve() {
  const requests: Request[] = [];
  vi.stubGlobal("fetch", (input: string, init?: RequestInit) => {
    const method = init?.method ?? "GET";
    const url = new URL(input, "http://localhost");
    const body = typeof init?.body === "string" ? JSON.parse(init.body) : undefined;
    requests.push({ method, url, body });
    if (world.failOnce.delete(`${method} ${url.pathname}`))
      return Promise.resolve(problem(500, "INTERNAL"));
    const held = world.holds.get(url.pathname.replace("/api/v1/tax-settlements/", ""));
    return (held ?? Promise.resolve()).then(() => answer({ method, url, body }));
  });
  return requests;
}

/** One configured company with an empty position and history. */
export function reset() {
  world.settings = settings;
  world.payableMinor = 0;
  world.events = [];
  world.previewStatus = "ready";
  world.failOnce = new Set();
  world.rejects = new Map();
  world.holds = new Map();
  world.loseOnce = new Set();
  remembered.clear();
}
