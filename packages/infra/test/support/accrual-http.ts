// FG32-B (D1208, D1209): the accrual ledger for HTTP and scenario tests — a fresh copy of the
// seeded template per test — and a client that previews before every confirm, as the page does.
import { randomUUID } from "node:crypto";
import { afterEach, expect } from "vitest";
import type { ClosePreviewDto } from "@erp/core/contracts";
import {
  AccrualService,
  type AccrualReversalFailure,
  type AccrualReversalTrigger,
  type AccrualStore,
  JournalService,
  MasterDataService,
  PeriodCloseService,
} from "@erp/core/application";
import { journalTools } from "../../src/storage/journals.ts";
import type {
  AccrualDetail,
  AccrualPage,
  AccrualPreviewResult,
  AccrualRequest,
  AccrualSettlePreview,
  AccrualSettleReceipt,
} from "@erp/core/contracts/accrual";
import { expectAccrualInvariants } from "./accrual-invariants.ts";
import { accrualAccounts, seedAccruals } from "./accrual-seed.ts";
import type { Call, Reply } from "./fx-worker-api.ts";
import { type InventoryTestLedger, useInventoryLedger } from "./inventory-ledger.ts";
import { withReadonly } from "./trade-ledger.ts";

/**
 * Registers the hooks that give every test its own copy of the seeded accrual ledger, and checks
 * the ledger invariants (AC5d, AC5e, AC8) after each test, before its copy is removed.
 */
export function useAccrualLedger(prefix: string, year = 2026): InventoryTestLedger {
  const env = useInventoryLedger(prefix, (filename) => seedAccruals(filename, "A", year));
  afterEach(() => expectAccrualInvariants(env.ledger.filename));
  return env;
}

type Failing = "reversals" | "settlements" | null;
type Repository = Parameters<Parameters<AccrualStore["write"]>[0]>[0];
/** The write transaction's repository with its `accrual_settlements` insert failing (AC6). */
const failingSettlementInsert = (repo: Repository): Repository =>
  new Proxy(repo, {
    get(target, property) {
      if (property === "insertAccrualSettlement")
        return () => Promise.reject(new Error("injected"));
      const value: unknown = Reflect.get(target, property, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
function failingStore(env: InventoryTestLedger): AccrualStore {
  const store: AccrualStore = env.store;
  return {
    read: (work) => store.read(work),
    write: (work) => store.write((repo) => work(failingSettlementInsert(repo))),
  };
}
/**
 * The in-process services `overServices` serves: journals, accruals, period maintenance and the
 * month-end close, both wired to the accrual service's `reverseDue` as `services.ts` wires them.
 * `failing = "reversals"`: every automatic R's write fails (§5 用例 3b), so it stays pending;
 * `"settlements"`: every accrual write fails at its last step, the settlement insert (AC6).
 * Each failed automatic R is recorded in `reversalFailures`.
 */
export function accrualServices(
  env: InventoryTestLedger,
  failing: Failing = null,
  reversalFailures: AccrualReversalFailure[] = [],
) {
  const journals = new JournalService(env.store, journalTools);
  const writer = failing === "settlements" ? failingStore(env) : env.store;
  const record = (failure: AccrualReversalFailure) => {
    reversalFailures.push(failure);
  };
  const accrual = new AccrualService(writer, journals, journalTools, record);
  const store: AccrualStore =
    failing === "reversals"
      ? { read: (work) => env.store.read(work), write: () => Promise.reject(new Error("down")) }
      : writer;
  const reverser = new AccrualService(store, journals, journalTools, record);
  const reverseDue: AccrualReversalTrigger = (company, month) =>
    reverser.reverseDue(company, month);
  return {
    journals,
    accrual,
    masterData: new MasterDataService(env.store, undefined, reverseDue),
    closing: new PeriodCloseService(env.store, journalTools, reverseDue),
  };
}

/** §5 用例 1: electricity 1,200.00 accrued in 2026-01 against accrued expenses. */
export const accrualRequest = (changes: Partial<AccrualRequest> = {}): AccrualRequest => ({
  kind: "expense",
  name: "1月电费",
  basis: "1 月电表 4,800 度 × 0.25 元",
  amountMinor: 120_000,
  period: "2026-01",
  balanceAccount: accrualAccounts.accruedExpenses,
  plAccount: accrualAccounts.electricity,
  ...changes,
});
/** §5 用例 2: interest income 800.00 accrued in 2026-03. */
export const revenueRequest = (changes: Partial<AccrualRequest> = {}) =>
  accrualRequest({
    kind: "revenue",
    name: "3月利息",
    amountMinor: 80_000,
    period: "2026-03",
    balanceAccount: accrualAccounts.interestReceivable,
    plAccount: accrualAccounts.interestIncome,
    ...changes,
  });

export const accrualUrl = (company: string) => `/api/v1/companies/${company}/accruals`;
type Action = "reverse" | "void";
const NO_FINGERPRINT = "0".repeat(64);

/** The §7 endpoints for `company`; each confirm previews first and sends that fingerprint. */
export function accrualHttp(call: Call, company = "A") {
  const base = accrualUrl(company);
  const preview = (request: AccrualRequest) => call("POST", `${base}/preview`, request);
  async function create(request: AccrualRequest, commandKey: string) {
    const shown = await preview(request);
    const result = shown.body as AccrualPreviewResult;
    const fingerprint =
      shown.status === 200 && result.status === "ok" ? result.preview.fingerprint : NO_FINGERPRINT;
    return call("POST", base, { ...request, commandKey, fingerprint });
  }
  async function created(request: AccrualRequest, commandKey: string) {
    const reply = await create(request, commandKey);
    expect(reply.status, JSON.stringify(reply.body)).toBe(201);
    return (reply.body as { accrualId: string }).accrualId;
  }
  const detail = async (id: string) => (await call("GET", `${base}/${id}`)).body as AccrualDetail;
  const page = async (cursor?: string) =>
    (await call("GET", cursor === undefined ? base : `${base}?cursor=${cursor}`))
      .body as AccrualPage;
  const settlePreview = (id: string, action: Action) =>
    call("POST", `${base}/${id}/${action}/preview`, {});
  async function settle(id: string, action: Action, commandKey: string): Promise<Reply> {
    const shown = await settlePreview(id, action);
    const fingerprint =
      shown.status === 200 ? (shown.body as AccrualSettlePreview).fingerprint : NO_FINGERPRINT;
    return call("POST", `${base}/${id}/${action}`, { commandKey, fingerprint });
  }
  async function settled(id: string, action: Action, commandKey: string) {
    const reply = await settle(id, action, commandKey);
    expect(reply.status, JSON.stringify(reply.body)).toBe(201);
    return reply.body as AccrualSettleReceipt;
  }
  return { preview, create, created, detail, page, settlePreview, settle, settled };
}

interface PeriodRow {
  readonly month: string;
  readonly status: string;
  readonly revision: number;
  readonly modules: readonly string[];
}
/** The period endpoints a user drives: maintenance, the month-end close and opening the next month. */
export function periodHttp(call: Call, company = "A") {
  async function period(month: string) {
    const reply = await call("GET", `/api/v1/periods?company=${company}&limit=500`);
    const found = (reply.body as { items: PeriodRow[] }).items.find((row) => row.month === month);
    if (!found) throw new Error(`No period ${month}`);
    return found;
  }
  async function setStatus(month: string, status: "open" | "frozen" | "closed") {
    const { revision, modules } = await period(month);
    const reason = "FG32-B period maintenance";
    const command = { company, month, revision, status, reason, confirmed: true, modules };
    return call("PUT", "/api/v1/periods", command);
  }
  async function closePreview(month: string) {
    const { revision } = await period(month);
    const command = { company, revision, commandId: randomUUID() };
    const reply = await call("POST", `/api/v1/periods/${month}/close-preview`, command);
    expect(reply.status, JSON.stringify(reply.body)).toBe(200);
    return { command, preview: reply.body as ClosePreviewDto };
  }
  async function close(month: string) {
    const { command, preview } = await closePreview(month);
    const confirm = { ...command, fingerprint: preview.fingerprint, confirmation: "CLOSE" };
    return call("POST", `/api/v1/periods/${month}/close`, confirm);
  }
  async function openNext(month: string) {
    const { revision } = await period(month);
    return call("POST", `/api/v1/periods/${month}/open-next`, { company, revision });
  }
  /** The existing year-end flow: January … November freeze (annual mode), then December closes. */
  async function closeYear(year: number) {
    for (let month = 1; month <= 12; month += 1) {
      const reply = await close(`${year}-${String(month).padStart(2, "0")}`);
      expect(reply.status, JSON.stringify(reply.body)).toBe(200);
    }
  }
  return { period, setStatus, closePreview, close, closeYear, openNext };
}

/** What a refused, previewed or replayed write must leave unchanged. */
export const accrualCounts = (filename: string) =>
  withReadonly(filename, (raw) => ({
    ...Object.fromEntries(
      [
        "journal_entries",
        "journal_lines",
        "journal_corrections",
        "journal_seals",
        "receipts",
        "accruals",
        "accrual_settlements",
      ].map((table) => [table, raw.prepare(`SELECT count(*) FROM ${table}`).pluck().get()]),
    ),
    periods: raw.prepare("SELECT group_concat(month||status) FROM periods").pluck().get(),
  }));

/** The company's cumulative turnover T: the highest seal's running total. */
export const turnoverOf = (filename: string, company = "A") =>
  withReadonly(filename, (raw) =>
    Number(
      raw
        .prepare("SELECT coalesce(max(turnover_minor),0) FROM journal_seals WHERE company_id=?")
        .pluck()
        .get(company),
    ),
  );
