// FG32-A (D1197) AC15 on the real ledger: §4a 用例 10–10e. The source journal is reversed, replaced
// or reclassified through the original journal channel's HTTP routes, never by writing tables.
import { describe, expect, it } from "vitest";
import {
  deferralCounts,
  deferralHttp,
  idCounter,
  scheduleRequest,
  useDeferralLedger,
} from "../support/deferral-schedule-http.ts";
import { deferralAccounts as acc, twoLines } from "../support/deferral-schedule-seed.ts";
import { correctJournal } from "../support/deferral-source-corrections.ts";
import type { DeferralEntryPreview } from "@erp/core/contracts/deferral-schedule";
import { type Call, expectFxError, overApi } from "../support/fx-worker-api.ts";

const { env, sources } = useDeferralLedger("erp-fg32a-invalidation");
const key = idCounter(500);
const prepaidLines = (amount: string) => twoLines(acc.prepaid, acc.cash, amount);
const periodUrl = (id: string, period: string) =>
  `/api/v1/companies/A/deferral-schedules/${id}/periods/${period}/post`;

/** The quota a new prepaid schedule on `source` would see. */
async function quotaOf(call: Call, source: string) {
  const shown = await deferralHttp(call, "A").preview(scheduleRequest(source, { totalMinor: 1 }));
  return shown.status === "ok" ? shown.preview.source.quotaMinor : (shown.source?.quotaMinor ?? -1);
}
/** 用例 10 step 1: schedule A on source O, 400.00 a month, January posted. */
async function scheduleWithJanuary(call: Call) {
  const http = deferralHttp(call, "A");
  const id = await http.created(scheduleRequest(sources.A.prepaid), key());
  await http.posted(id, "2026-01", key());
  return id;
}
const createReason = async (call: Call, source: string, totalMinor: number) => {
  const reply = await deferralHttp(call, "A").create(
    scheduleRequest(source, { totalMinor }),
    key(),
  );
  return reply.status === 201 ? 201 : (reply.body as { params: { reason: string } }).params.reason;
};

describe("FG32-A source invalidated after the schedule (AC15)", () => {
  it("runs 用例 10: a replaced source stops posting, and the new source inherits the posted 400.00", async () => {
    await overApi(env, async (call) => {
      const http = deferralHttp(call, "A");
      const id = await scheduleWithJanuary(call);
      const replaced = await correctJournal(
        call,
        "A",
        "replace",
        sources.A.prepaid,
        prepaidLines("1500.00"),
      );
      const corrected = replaced.at(-1) ?? "";
      const counts = await deferralCounts(env.ledger.filename);
      expectFxError(await http.periodPreview(id, "2026-02", "post"), 409, {
        reason: "source_reversed",
      });
      expectFxError(await http.periodConfirm(id, "2026-02", "post", key()), 409, {
        reason: "source_reversed",
      });
      expect(await deferralCounts(env.ledger.filename)).toEqual(counts);
      expect(await http.detail(id)).toMatchObject({
        sourceStatus: "reversed",
        postedMinor: 40_000,
        remainingMinor: 80_000,
      });
      expect(await quotaOf(call, corrected)).toBe(110_000);
      expect(await createReason(call, corrected, 110_001)).toBe("source_exceeded");
      expect(await createReason(call, corrected, 110_000)).toBe(201);
    });
  });

  it("runs 用例 10 step 5: reversing January first gives the corrected source all 1,500.00", async () => {
    await overApi(env, async (call) => {
      const id = await scheduleWithJanuary(call);
      const [, corrected = ""] = await correctJournal(
        call,
        "A",
        "replace",
        sources.A.prepaid,
        prepaidLines("1500.00"),
      );
      await deferralHttp(call, "A").posted(id, "2026-01", key(), "reverse");
      expect(await quotaOf(call, corrected)).toBe(150_000);
    });
  });

  it("runs 用例 10b: a source reversed between preview and confirm is source_reversed, not stale", async () => {
    await overApi(env, async (call) => {
      const id = await scheduleWithJanuary(call);
      const shown = await deferralHttp(call, "A").periodPreview(id, "2026-02", "post");
      const { fingerprint } = shown.body as DeferralEntryPreview;
      await correctJournal(call, "A", "reverse", sources.A.prepaid);
      const counts = await deferralCounts(env.ledger.filename);
      const confirm = { approve: true, commandKey: key(), fingerprint };
      expectFxError(await call("POST", periodUrl(id, "2026-02"), confirm), 409, {
        reason: "source_reversed",
      });
      expect(await deferralCounts(env.ledger.filename)).toEqual(counts);
    });
  });

  it("runs 用例 10c: a reclassified source's quota is its new lines less the posted 400.00", async () => {
    await overApi(env, async (call) => {
      await scheduleWithJanuary(call);
      const [reclassified = ""] = await correctJournal(
        call,
        "A",
        "reclassify",
        sources.A.prepaid,
        prepaidLines("1200.00"),
      );
      expect(await quotaOf(call, reclassified)).toBe(80_000);
    });
  });

  it("runs 用例 10d: a reversed sibling branch still counts, so 1,200.00 is never spread twice", async () => {
    await overApi(env, async (call) => {
      const http = deferralHttp(call, "A");
      const [reclassified = ""] = await correctJournal(
        call,
        "A",
        "reclassify",
        sources.A.prepaid,
        prepaidLines("1200.00"),
      );
      const id = await http.created(scheduleRequest(reclassified), key());
      await http.posted(id, "2026-01", key());
      await correctJournal(call, "A", "reverse", reclassified);
      const replaced = await correctJournal(
        call,
        "A",
        "replace",
        sources.A.prepaid,
        prepaidLines("1200.00"),
      );
      const corrected = replaced.at(-1) ?? "";
      expect(await quotaOf(call, corrected)).toBe(80_000);
      expect(await createReason(call, corrected, 80_001)).toBe("source_exceeded");
    });
  });

  it("runs 用例 10e: a lost response replays after the source is reversed; a new key is refused", async () => {
    await overApi(env, async (call) => {
      const http = deferralHttp(call, "A");
      const id = await scheduleWithJanuary(call);
      const shown = await http.periodPreview(id, "2026-02", "post");
      const command = {
        approve: true,
        commandKey: key(),
        fingerprint: (shown.body as DeferralEntryPreview).fingerprint,
      };
      const first = await call("POST", periodUrl(id, "2026-02"), command);
      expect(first.status).toBe(201);
      await correctJournal(call, "A", "reverse", sources.A.prepaid);
      const counts = await deferralCounts(env.ledger.filename);
      const retry = await call("POST", periodUrl(id, "2026-02"), command);
      expect([retry.status, retry.body]).toEqual([200, first.body]);
      expect(await deferralCounts(env.ledger.filename)).toEqual(counts);
      expectFxError(await http.periodConfirm(id, "2026-03", "post", key()), 409, {
        reason: "source_reversed",
      });
    });
  });
});
