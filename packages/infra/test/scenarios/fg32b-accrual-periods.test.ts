// FG32-B §4 D1209 on the real ledger: the year-end flow (用例 3, 3b, 3c, 3d), a frozen next month
// (用例 5, 5c) and voiding a pending accrual (用例 12) — every accrual reaches reversed or voided.
import { describe, expect, it } from "vitest";
import type { AccrualReversalFailure } from "@erp/core/application";
import type { AccrualSettleReceipt } from "@erp/core/contracts/accrual";
import {
  accrualCounts,
  accrualHttp,
  accrualRequest,
  accrualServices,
  periodHttp,
  useAccrualLedger,
} from "../support/accrual-http.ts";
import { accrualAccounts as acc } from "../support/accrual-seed.ts";
import { idCounter } from "../support/deferral-schedule-http.ts";
import { type Call, expectFxError, overServices } from "../support/fx-worker-api.ts";
import { withReadonly } from "../support/trade-ledger.ts";

const env = useAccrualLedger("erp-fg32b-periods");
const key = idCounter(200);
const december = accrualRequest({ name: "12月电费", period: "2026-12" });
const unchanged = (before: object) =>
  expect(accrualCounts(env.ledger.filename)).resolves.toEqual(before);
const corrections = (originalId: string) =>
  withReadonly(env.ledger.filename, (raw) =>
    raw
      .prepare("SELECT output_id, operation FROM journal_corrections WHERE original_id=?")
      .all(originalId),
  );

/** 用例 3's first half: A 2026-12-31 pending, then the real annual close of 2026-12. */
async function accrueDecemberAndClose(call: Call) {
  const http = accrualHttp(call);
  const periods = periodHttp(call);
  const id = await http.created(december, key());
  expect(await http.detail(id)).toMatchObject({ status: "pending", accrualDate: "2026-12-31" });
  expect((await http.page()).pendingCount).toBe(1);
  expectFxError(await http.settlePreview(id, "reverse"), 409, {
    reason: "period_closed",
    field: "reversalPeriod",
  });
  await periods.closeYear(2026);
  return id;
}

describe("FG32-B year-end flow (D1209 ②)", () => {
  it("用例 3, 3c: opening 2027-01 posts R 2027-01-01 through A's correction chain", async () => {
    await overServices(accrualServices(env), async (call) => {
      const http = accrualHttp(call);
      const id = await accrueDecemberAndClose(call);
      const opened = await periodHttp(call).openNext("2026-12");
      expect(opened.body).toMatchObject({
        month: "2027-01",
        status: "open",
        accrualReversals: { posted: 1, pending: 0 },
      });
      const detail = await http.detail(id);
      expect(detail).toMatchObject({ status: "reversed", reversalDate: "2027-01-01" });
      expect(detail.settlement).toMatchObject({ outcome: "reversed", date: "2027-01-01" });
      expect(await corrections(detail.accrualEntryId)).toEqual([
        { output_id: detail.settlement?.entryId, operation: "reverse" },
      ]);
      expect((await http.page()).pendingCount).toBe(0);
      const before = await accrualCounts(env.ledger.filename);
      expectFxError(await http.settle(id, "reverse", key()), 409, {
        reason: "already_settled",
        outcome: "reversed",
      });
      await unchanged(before);
    });
  });

  it("用例 3b, 3d: a failed automatic R stays pending, blocks the close, and is retried", async () => {
    let id = "";
    const failures: AccrualReversalFailure[] = [];
    await overServices(accrualServices(env, "reversals", failures), async (call) => {
      id = await accrueDecemberAndClose(call);
      const opened = await periodHttp(call).openNext("2026-12");
      expect(opened.body).toMatchObject({
        month: "2027-01",
        accrualReversals: { posted: 0, pending: 1 },
      });
    });
    expect(failures).toEqual([
      { company: "A", accrualId: id, month: "2027-01", reason: "error:unexpected" },
    ]);
    await overServices(accrualServices(env, null, failures), async (call) => {
      const periods = periodHttp(call);
      const { preview } = await periods.closePreview("2027-01");
      expect(preview.pendingAccrualCount).toBe(1);
      expect(preview.pendingAccruals).toEqual([
        expect.objectContaining({ id, name: "12月电费", period: "2026-12" }),
      ]);
      const before = await accrualCounts(env.ledger.filename);
      expectFxError(await periods.close("2027-01"), 409, { reason: "accrual_pending" });
      await unchanged(before);
      const again = await periods.openNext("2026-12");
      expect(again.body).toMatchObject({
        month: "2027-01",
        accrualReversals: { posted: 1, pending: 0 },
      });
      const settled = await periods.openNext("2026-12");
      expect(settled.body).toMatchObject({ accrualReversals: { posted: 0, pending: 0 } });
      expect((await periods.close("2027-01")).status).toBe(200);
    });
    expect(failures).toHaveLength(1);
  });

  it("用例 3b: the user posts the R by hand, after which 2027-01 closes", async () => {
    await overServices(accrualServices(env, "reversals"), async (call) => {
      const http = accrualHttp(call);
      const periods = periodHttp(call);
      const id = await accrueDecemberAndClose(call);
      await periods.openNext("2026-12");
      const receipt: AccrualSettleReceipt = await http.settled(id, "reverse", key());
      expect(receipt).toMatchObject({ accrualId: id, outcome: "reversed", date: "2027-01-01" });
      expect((await periods.close("2027-01")).status).toBe(200);
    });
  });
});

describe("FG32-B frozen next month (D1209 ①, ②)", () => {
  it("用例 5, 5c: R waits for 2026-05; closing it is refused until reopening posts R", async () => {
    await overServices(accrualServices(env), async (call) => {
      const http = accrualHttp(call);
      const periods = periodHttp(call);
      expect((await periods.setStatus("2026-05", "frozen")).status).toBe(200);
      const id = await http.created(accrualRequest({ name: "4月电费", period: "2026-04" }), key());
      expect(await http.detail(id)).toMatchObject({ status: "pending" });
      const before = await accrualCounts(env.ledger.filename);
      // Task book deviation (TL approved, A): maintenance keeps its existing 400 for "closed".
      expect((await periods.setStatus("2026-05", "closed")).status).toBe(400);
      expectFxError(await periods.close("2026-05"), 409, { reason: "accrual_pending" });
      await unchanged(before);
      const reopened = await periods.setStatus("2026-05", "open");
      expect(reopened.body).toMatchObject({
        status: "open",
        accrualReversals: { posted: 1, pending: 0 },
      });
      expect((await http.detail(id)).settlement).toMatchObject({ date: "2026-05-01" });
    });
  });
});

describe("FG32-B annual December cascade (D1209 ①)", () => {
  it("AC5c: closing December, which also closes the frozen June, waits for June's R", async () => {
    await overServices(accrualServices(env), async (call) => {
      const periods = periodHttp(call);
      expect((await periods.setStatus("2026-06", "frozen")).status).toBe(200);
      const may = accrualRequest({ name: "5月电费", period: "2026-05" });
      const id = await accrualHttp(call).created(may, key());
      for (const month of [1, 2, 3, 4, 5, 7, 8, 9, 10, 11])
        expect((await periods.close(`2026-${String(month).padStart(2, "0")}`)).status).toBe(200);
      const { preview } = await periods.closePreview("2026-12");
      expect(preview.pendingAccruals).toEqual([
        expect.objectContaining({ id, reversalDate: "2026-06-01" }),
      ]);
      const before = await accrualCounts(env.ledger.filename);
      expectFxError(await periods.close("2026-12"), 409, { reason: "accrual_pending" });
      await unchanged(before);
    });
  });
});

describe("FG32-B voiding a pending accrual (D1209 ③)", () => {
  it("用例 12: V on A's date frees the name; once M is closed voiding is period_closed", async () => {
    await overServices(accrualServices(env), async (call) => {
      const http = accrualHttp(call);
      const periods = periodHttp(call);
      const id = await http.created(december, key());
      const shown = await http.settlePreview(id, "void");
      expect(shown.body).toMatchObject({
        outcome: "voided",
        date: "2026-12-31",
        lines: [
          { account: acc.electricity, debitMinor: 0, creditMinor: 120_000 },
          { account: acc.accruedExpenses, debitMinor: 120_000, creditMinor: 0 },
        ],
      });
      const voided = await http.settled(id, "void", key());
      expect(voided).toMatchObject({ outcome: "voided", date: "2026-12-31" });
      expect(await http.detail(id)).toMatchObject({ status: "voided" });
      const again = await http.created(december, key());
      await periods.closeYear(2026);
      expectFxError(await http.settle(again, "void", key()), 409, {
        reason: "period_closed",
        field: "period",
      });
    });
  });
});
