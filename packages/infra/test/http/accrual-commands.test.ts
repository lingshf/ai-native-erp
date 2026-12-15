// FG32-B §7 AC5: what a confirm accepts, settle replay and staleness, two companies with the same
// request, and the keyset list with its pending count.
import { describe, expect, it } from "vitest";
import type { AccrualSettleReceipt } from "@erp/core/contracts/accrual";
import {
  accrualCounts,
  accrualHttp,
  accrualRequest,
  accrualServices,
  accrualUrl,
  periodHttp,
  useAccrualLedger,
} from "../support/accrual-http.ts";
import { addAccrualCompany } from "../support/accrual-seed.ts";
import { idCounter } from "../support/deferral-schedule-http.ts";
import { type Call, expectFxError, overServices } from "../support/fx-worker-api.ts";
import { withReadonly } from "../support/trade-ledger.ts";

const env = useAccrualLedger("erp-fg32b-commands");
const key = idCounter(600);
const serve = (requests: (call: Call) => Promise<void>) =>
  overServices(accrualServices(env), requests);
const unchangedSince = async (before: object) =>
  expect(await accrualCounts(env.ledger.filename)).toEqual(before);
const NOT_PREVIEWED = "a".repeat(64);

/** A pending accrual (2026-02 frozen) to settle; its void preview's fingerprint. */
async function pendingJanuary(call: Call, name = "1月电费") {
  const http = accrualHttp(call);
  const id = await http.created(accrualRequest({ name }), key());
  const shown = await http.settlePreview(id, "void");
  return { id, fingerprint: (shown.body as { fingerprint: string }).fingerprint };
}
async function freezeFebruary(call: Call) {
  expect((await periodHttp(call).setStatus("2026-02", "frozen")).status).toBe(200);
}

describe("FG32-B confirms (AC5, AC7)", () => {
  it("a create confirm needs both its key and fingerprint; a settle confirm takes nothing else", async () => {
    await serve(async (call) => {
      await freezeFebruary(call);
      const { id, fingerprint } = await pendingJanuary(call);
      const before = await accrualCounts(env.ledger.filename);
      const create = (body: object) => call("POST", accrualUrl("A"), body);
      expect((await create({ ...accrualRequest(), fingerprint })).status).toBe(400);
      expect((await create({ ...accrualRequest(), commandKey: key() })).status).toBe(400);
      const base = `${accrualUrl("A")}/${id}`;
      const signed = { commandKey: key(), fingerprint };
      for (const extra of [{ date: "2026-02-01" }, { amountMinor: 1 }, { plAccount: "6610" }])
        expect((await call("POST", `${base}/reverse`, { ...signed, ...extra })).status).toBe(400);
      expect((await call("POST", `${base}/void`, { commandKey: key() })).status).toBe(400);
      expect((await call("POST", `${base}/void`, { fingerprint })).status).toBe(400);
      expect((await call("POST", `${base}/void/preview`, { amountMinor: 1 })).status).toBe(400);
      expect((await call("GET", `${accrualUrl("A")}/not-an-id`)).status).toBe(400);
      await unchangedSince(before);
    });
  });

  it("a settle confirm replays with its key and fingerprint, is stale or reused otherwise", async () => {
    await serve(async (call) => {
      await freezeFebruary(call);
      const first = await pendingJanuary(call);
      const second = await pendingJanuary(call, "1月水费");
      const base = (id: string) => `${accrualUrl("A")}/${id}/void`;
      const before = await accrualCounts(env.ledger.filename);
      const stale = { commandKey: key(), fingerprint: NOT_PREVIEWED };
      expectFxError(await call("POST", base(first.id), stale), 409, { reason: "stale" });
      await unchangedSince(before);
      const signed = { commandKey: key(), fingerprint: first.fingerprint };
      const voided = await call("POST", base(first.id), signed);
      expect(voided.status).toBe(201);
      const after = await accrualCounts(env.ledger.filename);
      const replay = await call("POST", base(first.id), signed);
      expect(replay).toEqual({ status: 200, body: voided.body as AccrualSettleReceipt });
      const refingered = { ...signed, fingerprint: NOT_PREVIEWED };
      expectFxError(await call("POST", base(first.id), refingered), 409, {
        reason: "command_reused",
      });
      const reused = { ...signed, fingerprint: second.fingerprint };
      expectFxError(await call("POST", base(second.id), reused), 409, {
        reason: "command_reused",
      });
      await unchangedSince(after);
    });
  });

  it("two companies may confirm the same request with the same key", async () => {
    await addAccrualCompany(env.store, "B", 2026, idCounter(9000));
    await serve(async (call) => {
      const commandKey = key();
      const inA = await accrualHttp(call, "A").created(accrualRequest(), commandKey);
      const inB = await accrualHttp(call, "B").created(accrualRequest(), commandKey);
      expect(inB).not.toBe(inA);
      expect(await accrualHttp(call, "B").detail(inB)).toMatchObject({ status: "reversed" });
    });
  });
});

describe("FG32-B list (AC5)", () => {
  it("pages 51 accruals of one date as 50 and 1, and counts every pending one", async () => {
    await serve(async (call) => {
      await freezeFebruary(call);
      const http = accrualHttp(call);
      for (let index = 0; index < 51; index += 1)
        await http.created(accrualRequest({ name: `电费 ${index}`, amountMinor: 100 }), key());
      const first = await http.page();
      expect(first.items).toHaveLength(50);
      const rest = await http.page(first.next ?? "");
      expect(rest).toMatchObject({ next: null, pendingCount: 51 });
      const ids = new Set([...first.items, ...rest.items].map((item) => item.id));
      expect(ids.size).toBe(51);
      const pending = await withReadonly(env.ledger.filename, (raw) =>
        raw
          .prepare(
            `SELECT count(*) FROM accruals a WHERE NOT EXISTS
             (SELECT 1 FROM accrual_settlements s WHERE s.accrual_id=a.id)`,
          )
          .pluck()
          .get(),
      );
      expect(first.pendingCount).toBe(pending);
      expect((await http.page("not-a-cursor")).items).toEqual(first.items);
    });
  });
});
