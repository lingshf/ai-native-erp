// FG32-A (D1197): the deferral schedule ledger for HTTP and scenario tests — a fresh copy of the
// seeded template per test — and a client that previews before every confirm, as the page does.
import { expect } from "vitest";
import { JournalService } from "@erp/core/application";
import type {
  DeferralEntryPreview,
  DeferralPeriodReceipt,
  DeferralPreviewResult,
  DeferralScheduleDetail,
  DeferralScheduleRequest,
  DeferralSchedulePage,
} from "@erp/core/contracts/deferral-schedule";
import { journalTools } from "../../src/storage/journals.ts";
import {
  type DeferralSourceIds,
  deferralAccounts,
  type SourceLine,
  postSourceJournal,
  seedDeferralSchedules,
} from "./deferral-schedule-seed.ts";
import type { Call, Reply } from "./fx-worker-api.ts";
import { fixedId, type InventoryTestLedger, useInventoryLedger } from "./inventory-ledger.ts";
import { withReadonly } from "./trade-ledger.ts";

export const SEED_TODAY = "2026-01-05";
/** A counter of fixed version-4 ids from `start`. */
export function idCounter(start: number) {
  let next = start;
  return () => fixedId(next++);
}

export interface DeferralLedger {
  readonly env: InventoryTestLedger;
  /** Each company's seeded source journals, known once the template is seeded. */
  readonly sources: DeferralSourceIds;
}

/** Registers the hooks that give every test its own copy of the seeded deferral ledger. */
export function useDeferralLedger(prefix: string): DeferralLedger {
  const sources = {} as DeferralSourceIds;
  const env = useInventoryLedger(prefix, async (filename) => {
    Object.assign(
      sources,
      await seedDeferralSchedules(filename, { today: SEED_TODAY, nextId: idCounter(1) }),
    );
  });
  return { env, sources };
}

/** Ids for journals a test posts itself, above the seed's and never reused within a test file. */
const extraIds = idCounter(9000);
/** Posts a further source journal on `env`'s ledger, outside the API. */
export const postExtraSource = (
  env: InventoryTestLedger,
  company: string,
  lines: readonly SourceLine[],
  date = SEED_TODAY,
) => postSourceJournal(new JournalService(env.store, journalTools), company, extraIds, date, lines);

/** §5 用例 1's dates on the seeded prepaid source: 1,200.00 over 2026-01 … 2026-03, 400.00 a month. */
export const scheduleRequest = (
  sourceJournalId: string,
  changes: Partial<DeferralScheduleRequest> = {},
): DeferralScheduleRequest => ({
  kind: "prepaid",
  method: "monthly",
  name: "Insurance 2026 Q1",
  totalMinor: 120_000,
  startDate: "2026-01-01",
  endDate: "2026-03-31",
  balanceAccount: deferralAccounts.prepaid,
  plAccount: deferralAccounts.expense,
  sourceJournalId,
  ...changes,
});

export const deferralUrl = (company: string) => `/api/v1/companies/${company}/deferral-schedules`;
const periodUrl = (company: string, id: string, period: string, action: "post" | "reverse") =>
  `${deferralUrl(company)}/${id}/periods/${period}/${action}`;

/** The §9 endpoints for `company`; each confirm previews first and sends that fingerprint. */
export function deferralHttp(call: Call, company: string) {
  const base = deferralUrl(company);
  async function preview(request: DeferralScheduleRequest) {
    const reply = await call("POST", `${base}/preview`, request);
    expect(reply.status, JSON.stringify(reply.body)).toBe(200);
    return reply.body as DeferralPreviewResult;
  }
  async function create(request: DeferralScheduleRequest, commandKey: string) {
    const shown = await preview(request);
    const fingerprint = shown.status === "ok" ? shown.preview.fingerprint : "0".repeat(64);
    return call("POST", base, { ...request, commandKey, fingerprint });
  }
  async function created(request: DeferralScheduleRequest, commandKey: string) {
    const reply = await create(request, commandKey);
    expect(reply.status, JSON.stringify(reply.body)).toBe(201);
    return (reply.body as { scheduleId: string }).scheduleId;
  }
  const detail = async (id: string) =>
    (await call("GET", `${base}/${id}`)).body as DeferralScheduleDetail;
  const page = async (cursor?: string) =>
    (await call("GET", cursor === undefined ? base : `${base}?cursor=${cursor}`))
      .body as DeferralSchedulePage;
  const periodPreview = (id: string, period: string, action: "post" | "reverse") =>
    call("POST", periodUrl(company, id, period, action), {});
  async function periodConfirm(
    id: string,
    period: string,
    action: "post" | "reverse",
    commandKey: string,
  ): Promise<Reply> {
    const shown = await periodPreview(id, period, action);
    const fingerprint =
      shown.status === 200 ? (shown.body as DeferralEntryPreview).fingerprint : "0".repeat(64);
    return call("POST", periodUrl(company, id, period, action), {
      approve: true,
      commandKey,
      fingerprint,
    });
  }
  async function posted(
    id: string,
    period: string,
    commandKey: string,
    action: "post" | "reverse" = "post",
  ) {
    const reply = await periodConfirm(id, period, action, commandKey);
    expect(reply.status, JSON.stringify(reply.body)).toBe(201);
    return reply.body as DeferralPeriodReceipt;
  }
  return { preview, create, created, detail, page, periodPreview, periodConfirm, posted };
}

/** Journal and deferral row counts: what a refused or replayed write must leave unchanged. */
export const deferralCounts = (filename: string) =>
  withReadonly(filename, (raw) =>
    Object.fromEntries(
      ["journal_entries", "deferral_schedules", "deferral_postings", "deferral_reversals"].map(
        (table) => [table, raw.prepare(`SELECT count(*) FROM ${table}`).pluck().get()],
      ),
    ),
  );
