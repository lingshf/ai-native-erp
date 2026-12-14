// FG32-A (D1197) AC3, AC5, AC6 over the production worker executor and HTTP API: DEFER journals and
// their source refs, each §6 posting refusal, replays and the §7 reversal order.
import { describe, expect, it } from "vitest";
import { MasterDataService } from "@erp/core/application";
import {
  deferralCounts,
  deferralHttp,
  idCounter,
  scheduleRequest,
  useDeferralLedger,
} from "../support/deferral-schedule-http.ts";
import { deferralAccounts } from "../support/deferral-schedule-seed.ts";
import { type Call, expectFxError, overApi } from "../support/fx-worker-api.ts";

const { env, sources } = useDeferralLedger("erp-fg32a-http");
const keys = () => idCounter(100);
type Entry = { module: string; sourceRef: string; lines: { account: string; debit: number }[] };
const entryOf = async (call: Call, id: string) =>
  ((await call("GET", `/api/v1/journals/${id}?company=A`)).body as { entry: Entry }).entry;
const periodUrl = (id: string, period: string) =>
  `/api/v1/companies/A/deferral-schedules/${id}/periods/${period}/post`;

describe("FG32-A period posting (AC3, AC5)", () => {
  it("posts a DEFER journal per period under the four source ref forms", async () => {
    const key = keys();
    await overApi(env, async (call) => {
      const http = deferralHttp(call, "A");
      const id = await http.created(scheduleRequest(sources.A.prepaid), key());
      const receipts = [
        await http.posted(id, "2026-01", key()),
        await http.posted(id, "2026-01", key(), "reverse"),
        await http.posted(id, "2026-01", key()),
        await http.posted(id, "2026-01", key(), "reverse"),
      ];
      const entries = [];
      for (const receipt of receipts) entries.push(await entryOf(call, receipt.entryId));
      expect(entries.map((entry) => entry.sourceRef)).toEqual(
        ["post", "rev", "post:2", "rev:2"].map((tail) => `DEFER:${id}:2026-01:${tail}`),
      );
      expect(entries.every((entry) => entry.module === "DEFER")).toBe(true);
      expect(entries[0]?.lines.map(({ account, debit }) => [account, debit])).toEqual([
        [deferralAccounts.expense, 40_000],
        [deferralAccounts.prepaid, 0],
      ]);
      const states = (await http.detail(id)).periods.map((period) => period.state);
      expect(states).toEqual(["reversedToPost", "toPost", "toPost"]);
    });
  });

  it("refuses already_posted, out_of_order, stale and command_reused", async () => {
    const key = keys();
    await overApi(env, async (call) => {
      const http = deferralHttp(call, "A");
      const id = await http.created(scheduleRequest(sources.A.prepaid), key());
      const posted = key();
      await http.posted(id, "2026-01", posted);
      expectFxError(await http.periodConfirm(id, "2026-01", "post", key()), 409, {
        reason: "already_posted",
      });
      expectFxError(await http.periodConfirm(id, "2026-03", "post", key()), 409, {
        reason: "out_of_order",
        period: "2026-02",
      });
      const stale = { approve: true, commandKey: key(), fingerprint: "a".repeat(64) };
      expectFxError(await call("POST", periodUrl(id, "2026-02"), stale), 409, { reason: "stale" });
      expectFxError(await http.periodConfirm(id, "2026-02", "post", posted), 409, {
        reason: "command_reused",
      });
    });
  });

  it("refuses nothing_to_post for a zero period and period_closed for one not yet open", async () => {
    const key = keys();
    await overApi(env, async (call) => {
      const http = deferralHttp(call, "A");
      const late = scheduleRequest(sources.A.prepaid, {
        method: "daily",
        totalMinor: 1,
        startDate: "2026-04-30",
        endDate: "2026-05-01",
      });
      const tail = await http.created(late, key());
      await http.posted(tail, "2026-04", key());
      expectFxError(await http.periodConfirm(tail, "2026-05", "post", key()), 409, {
        reason: "nothing_to_post",
      });
      const spring = scheduleRequest(sources.A.prepaid, {
        totalMinor: 60_000,
        startDate: "2026-04-01",
        endDate: "2026-05-31",
      });
      const id = await http.created(spring, key());
      await http.posted(id, "2026-04", key());
      expectFxError(await http.periodConfirm(id, "2026-05", "post", key()), 409, {
        reason: "period_closed",
      });
      expect((await http.detail(id)).periods.map((period) => period.state)).toEqual([
        "posted",
        "notDue",
      ]);
    });
  });

  it("replays a lost response with the same key after the period closes, writing nothing", async () => {
    const key = keys();
    const posting = key();
    let id = "";
    let receipt: unknown;
    await overApi(env, async (call) => {
      const http = deferralHttp(call, "A");
      id = await http.created(scheduleRequest(sources.A.prepaid), key());
      receipt = await http.posted(id, "2026-01", posting);
    });
    await new MasterDataService(env.store).setPeriod("A", "2026-01", 1, "frozen", "FG32-A", true);
    const counts = await deferralCounts(env.ledger.filename);
    await overApi(env, async (call) => {
      const retry = { approve: true, commandKey: posting, fingerprint: "b".repeat(64) };
      const again = await call("POST", periodUrl(id, "2026-01"), retry);
      expect(again.status, JSON.stringify(again.body)).toBe(200);
      expect(again.body).toEqual(receipt);
    });
    expect(await deferralCounts(env.ledger.filename)).toEqual(counts);
  });
});

describe("FG32-A companies and list (AC5)", () => {
  it("replays a lost create with the same key: the same schedule, nothing written", async () => {
    const key = keys();
    await overApi(env, async (call) => {
      const http = deferralHttp(call, "A");
      const creating = key();
      const id = await http.created(scheduleRequest(sources.A.prepaid), creating);
      const counts = await deferralCounts(env.ledger.filename);
      const again = await http.create(scheduleRequest(sources.A.prepaid), creating);
      expect([again.status, again.body]).toEqual([200, { scheduleId: id }]);
      expect(await deferralCounts(env.ledger.filename)).toEqual(counts);
    });
  });

  it("keeps two companies' identical requests and command keys apart", async () => {
    const key = keys();
    await overApi(env, async (call) => {
      const sharedKey = key();
      const [a, b] = [deferralHttp(call, "A"), deferralHttp(call, "B")];
      const inA = await a.created(scheduleRequest(sources.A.prepaid), sharedKey);
      const inB = await b.created(scheduleRequest(sources.B.prepaid), sharedKey);
      expect(inA).not.toBe(inB);
      const postingKey = key();
      await a.posted(inA, "2026-01", postingKey);
      await b.posted(inB, "2026-01", postingKey);
      expect((await call("GET", `/api/v1/companies/B/deferral-schedules/${inA}`)).status).toBe(404);
      expect((await b.page()).items.map((item) => item.id)).toEqual([inB]);
    });
  });

  it("pages 51 schedules created the same day, 50 a page, none missed or repeated", async () => {
    const key = keys();
    await overApi(env, async (call) => {
      const http = deferralHttp(call, "A");
      const created = new Set<string>();
      for (let index = 0; index < 51; index++)
        created.add(
          await http.created(scheduleRequest(sources.A.prepaid, { totalMinor: 1 }), key()),
        );
      const first = await http.page();
      expect(first.items).toHaveLength(50);
      expect(first.next).not.toBeNull();
      const second = await http.page(first.next ?? "");
      expect([second.items.length, second.next]).toEqual([1, null]);
      const listed = [...first.items, ...second.items].map((item) => item.id);
      expect(new Set(listed)).toEqual(created);
      expect(listed).toHaveLength(51);
    });
  });
});

describe("FG32-A reversal (AC6)", () => {
  it("runs §7 用例 8: four postings and one reversal, 1,000.00 posted, nothing left", async () => {
    const key = keys();
    await overApi(env, async (call) => {
      const http = deferralHttp(call, "A");
      const request = scheduleRequest(sources.A.prepaid, { totalMinor: 100_000 });
      const id = await http.created(request, key());
      await http.posted(id, "2026-01", key());
      await http.posted(id, "2026-02", key());
      await http.posted(id, "2026-02", key(), "reverse");
      expectFxError(await http.periodConfirm(id, "2026-02", "reverse", key()), 409, {
        reason: "already_reversed",
      });
      await http.posted(id, "2026-02", key());
      await http.posted(id, "2026-03", key());
      expectFxError(await http.periodConfirm(id, "2026-01", "reverse", key()), 409, {
        reason: "reverse_order",
      });
      const detail = await http.detail(id);
      expect([detail.postedMinor, detail.remainingMinor]).toEqual([100_000, 0]);
    });
    const counts = await deferralCounts(env.ledger.filename);
    expect([counts.deferral_postings, counts.deferral_reversals]).toEqual([4, 1]);
  });

  it("refuses period_closed when the reversed posting's month is no longer open", async () => {
    const key = keys();
    let id = "";
    await overApi(env, async (call) => {
      const http = deferralHttp(call, "A");
      id = await http.created(scheduleRequest(sources.A.prepaid), key());
      await http.posted(id, "2026-01", key());
    });
    await new MasterDataService(env.store).setPeriod("A", "2026-01", 1, "frozen", "FG32-A", true);
    await overApi(env, async (call) => {
      const http = deferralHttp(call, "A");
      expectFxError(await http.periodConfirm(id, "2026-01", "reverse", key()), 409, {
        reason: "period_closed",
      });
    });
  });
});
