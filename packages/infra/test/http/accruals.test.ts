// FG32-B §7 (D1208, D1209): the accrual endpoints on the real ledger — status codes, refusals with
// their fields, replay, what each refusal leaves unchanged, and the A and R journals ✦ reads.
import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { AiAssistantService, AiInterpretService } from "@erp/core/application";
import type { AccrualPreviewResult } from "@erp/core/contracts/accrual";
import { executorAiReads } from "../../src/ai-composition.ts";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import {
  accrualCounts,
  accrualHttp,
  accrualRequest,
  accrualServices,
  accrualUrl,
  revenueRequest,
  useAccrualLedger,
} from "../support/accrual-http.ts";
import { accrualAccounts as acc, forcePeriodStatus } from "../support/accrual-seed.ts";
import { idCounter } from "../support/deferral-schedule-http.ts";
import { recordingPort } from "../support/ai-intent.ts";
import {
  type Call,
  expectFxError,
  overApi,
  overServices,
  type WorkerServices,
} from "../support/fx-worker-api.ts";
import { withReadonly } from "../support/trade-ledger.ts";

const env = useAccrualLedger("erp-fg32b-http");
const key = idCounter(100);
const serve = (requests: Parameters<typeof overServices>[1]) =>
  overServices(accrualServices(env), requests);

describe("FG32-B accrual endpoints", () => {
  it("用例 1: the worker API posts A and R as a pair and lists the accrual as reversed", async () => {
    await overApi(env, async (call) => {
      const http = accrualHttp(call);
      const shown = (await http.preview(accrualRequest())).body as AccrualPreviewResult;
      if (shown.status !== "ok") throw new Error(JSON.stringify(shown));
      expect(shown.preview).toMatchObject({
        path: "paired",
        accrualDate: "2026-01-31",
        reversalDate: "2026-02-01",
        accrual: {
          date: "2026-01-31",
          lines: [
            { account: acc.electricity, debitMinor: 120_000, creditMinor: 0 },
            { account: acc.accruedExpenses, debitMinor: 0, creditMinor: 120_000 },
          ],
        },
        reversal: {
          date: "2026-02-01",
          lines: [
            { account: acc.electricity, debitMinor: 0, creditMinor: 120_000 },
            { account: acc.accruedExpenses, debitMinor: 120_000, creditMinor: 0 },
          ],
        },
      });
      const id = await http.created(accrualRequest(), key());
      const detail = await http.detail(id);
      expect(detail).toMatchObject({ status: "reversed", period: "2026-01" });
      expect(detail.settlement).toMatchObject({ outcome: "reversed", date: "2026-02-01" });
      expect(detail.settlement?.originalId).toBe(detail.accrualEntryId);
      const page = await http.page();
      expect(page).toMatchObject({ next: null, pendingCount: 0 });
      expect(page.items.map((item) => [item.id, item.status])).toEqual([[id, "reversed"]]);
    });
  });

  it("用例 9: the same key replays 200 even after M closed; a changed request is command_reused", async () => {
    await serve(async (call) => {
      const http = accrualHttp(call);
      const commandKey = key();
      const id = await http.created(accrualRequest(), commandKey);
      const before = await accrualCounts(env.ledger.filename);
      forcePeriodStatus(env.ledger.filename, "2026-01", "closed");
      // The lost response's retry carries the original preview's fingerprint; the key decides.
      const replay = await http.create(accrualRequest(), commandKey);
      expect(replay).toEqual({ status: 200, body: { accrualId: id } });
      const moved = await http.create(accrualRequest({ period: "2026-02" }), commandKey);
      expectFxError(moved, 409, { reason: "command_reused" });
      expect(await accrualCounts(env.ledger.filename)).toEqual({
        ...before,
        periods: expect.any(String),
      });
    });
  });

  it("用例 6, 5b, 7, 8: refusals name their field and write nothing", async () => {
    await serve(async (call) => {
      const http = accrualHttp(call);
      await http.created(accrualRequest(), key());
      const before = await accrualCounts(env.ledger.filename);
      expectFxError(await http.create(accrualRequest({ name: "1月电费 " }), key()), 409, {
        reason: "duplicate",
      });
      const invalid = await http.preview(accrualRequest({ amountMinor: 0 }));
      expect(invalid.body).toEqual({
        status: "invalid",
        issues: [{ path: "amountMinor", code: "amount" }],
      });
      expectFxError(await http.create(accrualRequest({ amountMinor: 0 }), key()), 400, {
        reason: "amount",
        path: "amountMinor",
      });
      forcePeriodStatus(env.ledger.filename, "2026-05", "closed");
      expectFxError(await http.preview(accrualRequest({ period: "2026-04" })), 409, {
        reason: "period_closed",
        field: "reversalPeriod",
      });
      forcePeriodStatus(env.ledger.filename, "2026-06", "closed");
      expectFxError(await http.create(accrualRequest({ period: "2026-06" }), key()), 409, {
        reason: "period_closed",
        field: "period",
      });
      const after = await accrualCounts(env.ledger.filename);
      expect({ ...after, periods: "" }).toEqual({ ...before, periods: "" });
      await http.created(accrualRequest({ name: "1月电费", period: "2026-02" }), key());
    });
  });

  it("a confirm whose fingerprint is not the preview's is stale and writes nothing", async () => {
    await serve(async (call) => {
      const before = await accrualCounts(env.ledger.filename);
      const reply = await call("POST", accrualUrl("A"), {
        ...revenueRequest(),
        commandKey: key(),
        fingerprint: "f".repeat(64),
      });
      expectFxError(reply, 409, { reason: "stale" });
      expect(await accrualCounts(env.ledger.filename)).toEqual(before);
    });
  });

  it("用例 13 and §7: settling takes `{}` to preview, refuses a settled accrual, 404s the unknown", async () => {
    await serve(async (call) => {
      const http = accrualHttp(call);
      const id = await http.created(revenueRequest(), key());
      const base = `${accrualUrl("A")}/${id}`;
      expect((await call("POST", `${base}/void/preview`, { date: "2026-03-31" })).status).toBe(400);
      expectFxError(await http.settlePreview(id, "void"), 409, {
        reason: "already_settled",
        outcome: "reversed",
      });
      expectFxError(await http.settle(id, "reverse", key()), 409, {
        reason: "already_settled",
        outcome: "reversed",
      });
      const unknown = `${accrualUrl("A")}/${key()}`;
      expect((await call("GET", unknown)).status).toBe(404);
      expect((await call("POST", `${unknown}/reverse/preview`, {})).status).toBe(404);
    });
  });
});

type Entry = { module: string | null; sourceRef: string };
const entryOf = async (call: Call, id: string) =>
  ((await call("GET", `/api/v1/journals/${id}?company=A`)).body as { entry: Entry }).entry;
/** The seeded cash sale: a manual journal, whose ✦ context is main's key set. */
const seededSaleId = () =>
  withReadonly(
    env.ledger.filename,
    (raw) =>
      raw
        .prepare("SELECT id FROM journal_entries WHERE source_ref LIKE 'FG32A-SOURCE-%'")
        .pluck()
        .get() as string,
  );
const keysOf = (value: unknown) => Object.keys(value as object).sort();

describe("FG32-B journals A and R (AC3, AC9)", () => {
  it("posts both under ACCRUE with their two source refs; ✦ reads them with main's key set", async () => {
    const saleId = await seededSaleId();
    const adapter = recordingPort(new DemoAiAdapter());
    await overApi(
      env,
      async (call) => {
        const http = accrualHttp(call);
        const detail = await http.detail(await http.created(accrualRequest(), key()));
        const ids = [detail.accrualEntryId, detail.settlement?.entryId ?? ""];
        const entries = await Promise.all(ids.map((id) => entryOf(call, id)));
        expect(entries.map((entry) => [entry.module, entry.sourceRef])).toEqual([
          ["ACCRUE", `ACCRUE:${detail.id}:post`],
          ["ACCRUE", `ACCRUE:${detail.id}:rev`],
        ]);
        for (const journalId of [saleId, ...ids]) {
          const scope = { kind: "journalEntry", journalId };
          const body = { company: "A", month: "2026-01", scope, teaching: true, language: "en" };
          expect((await call("POST", "/api/v1/ai/interpret", body)).status).toBe(200);
        }
        expect(adapter.calls).toHaveLength(3);
        const [sale, ...accrual] = adapter.calls.map(
          (sent) => sent.context as { entry: { module: string | null } },
        );
        for (const context of accrual) {
          expect(context.entry.module).toBe("ACCRUE");
          expect(keysOf(context)).toEqual(keysOf(sale));
          expect(keysOf(context.entry)).toEqual(keysOf(sale?.entry));
        }
      },
      (services: WorkerServices) => {
        const reads = executorAiReads(services);
        return {
          aiProvider: "demo",
          assistant: new AiAssistantService(reads, adapter.port, { id: randomUUID }, 3000),
          aiInterpret: new AiInterpretService(reads.interpret, adapter.port, 3000),
        };
      },
    );
  });
});
