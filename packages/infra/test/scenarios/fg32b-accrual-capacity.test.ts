// FG32-B §4 D1210 on the real ledger: every pending accrual reserves its R's turnover capacity, so
// T + Rsv ≤ MAX after every commit and a pending accrual can always be settled (用例 8b–8f).
import { describe, expect, it } from "vitest";
import {
  accrualCounts,
  accrualHttp,
  accrualRequest,
  accrualServices,
  periodHttp,
  turnoverOf,
  useAccrualLedger,
} from "../support/accrual-http.ts";
import { accrualAccounts as acc, fillTurnover } from "../support/accrual-seed.ts";
import { idCounter } from "../support/deferral-schedule-http.ts";
import { postSourceJournal, twoLines } from "../support/deferral-schedule-seed.ts";
import { expectFxError, type Call, overServices } from "../support/fx-worker-api.ts";

const MAX = Number.MAX_SAFE_INTEGER;
const env = useAccrualLedger("erp-fg32b-capacity");
const key = idCounter(300);
const manualKey = idCounter(8000);
const serve = (requests: (call: Call) => Promise<void>) =>
  overServices(accrualServices(env), requests);
const filename = () => env.ledger.filename;
/** A manual journal in May of `amount` ("x.xx"), checked against T + Rsv by the journal service. */
const postMay = (amount: string) =>
  postSourceJournal(
    env.ledger.journals,
    "A",
    manualKey,
    "2026-05-20",
    twoLines(acc.cash, acc.interestIncome, amount),
  );
/** A journal past the capacity left is refused with the journal service's existing error. */
async function refusedMay(amount: string) {
  const before = await accrualCounts(filename());
  await expect(postMay(amount)).rejects.toMatchObject({
    name: "DomainError",
    issue: { scope: "journals", rule: "money" },
  });
  expect(await accrualCounts(filename())).toEqual(before);
}
/** §5 用例 8d's state: 250 cents of capacity, June frozen, a pending 100-cent accrual for May. */
async function pendingInMay(call: Call) {
  await fillTurnover(env, 250);
  expect((await periodHttp(call).setStatus("2026-06", "frozen")).status).toBe(200);
  const request = accrualRequest({ name: "5月电费", period: "2026-05", amountMinor: 100 });
  const id = await accrualHttp(call).created(request, key());
  expect(await turnoverOf(filename())).toBe(MAX - 150);
  return id;
}

/**
 * AC5e at the period close: a pending December accrual of 1.00 and January … November frozen; then
 * only `spare` cents of capacity are left beyond what the December closing journal and Rsv need.
 */
async function decemberWithSpare(call: Call, spare: number) {
  const periods = periodHttp(call);
  const request = accrualRequest({ name: "12月电费", period: "2026-12", amountMinor: 100 });
  await accrualHttp(call).created(request, key());
  for (let month = 1; month <= 11; month += 1)
    expect((await periods.close(`2026-${String(month).padStart(2, "0")}`)).status).toBe(200);
  const { preview } = await periods.closePreview("2026-12");
  const closing = preview.lines.reduce((sum, line) => sum + line.debit, 0);
  await fillTurnover(env, closing + 100 + spare, "2026-12-10");
}

describe("FG32-B turnover capacity (D1210)", () => {
  it("AC5e: the December closing journal fits when T + closing + Rsv is exactly MAX", async () => {
    await serve(async (call) => {
      await decemberWithSpare(call, 0);
      expect((await periodHttp(call).close("2026-12")).status).toBe(200);
    });
  });

  it("AC5e: one cent short only counting Rsv, the close keeps its existing refusal", async () => {
    await serve(async (call) => {
      await decemberWithSpare(call, -1);
      const before = await accrualCounts(filename());
      const { revision } = await periodHttp(call).period("2026-12");
      const command = { company: "A", revision, commandId: crypto.randomUUID() };
      const refused = await call("POST", "/api/v1/periods/2026-12/close-preview", command);
      expect(refused.status, JSON.stringify(refused.body)).toBe(503);
      expect(await accrualCounts(filename())).toEqual(before);
    });
  });

  it("用例 8b, 8c: a paired accrual needs 2a; one cent over is refused in preview and confirm", async () => {
    const t0 = await fillTurnover(env, MAX - 100_000);
    expect(t0).toBe(100_000);
    const largest = Math.floor((MAX - t0) / 2);
    await serve(async (call) => {
      const http = accrualHttp(call);
      const over = accrualRequest({ amountMinor: largest + 1 });
      const before = await accrualCounts(filename());
      const refused = { reason: "turnover_exceeded", field: "amountMinor" };
      expectFxError(await http.preview(over), 409, refused);
      expectFxError(await http.create(over, key()), 409, refused);
      expect(await accrualCounts(filename())).toEqual(before);
      expect(await turnoverOf(filename())).toBe(t0);
      await http.created(accrualRequest({ amountMinor: largest }), key());
      expect(await turnoverOf(filename())).toBe(MAX - 1);
    });
  });

  it("用例 8d: the reserve refuses 1.00 but posts 0.50; opening June posts R up to MAX", async () => {
    await serve(async (call) => {
      await pendingInMay(call);
      await refusedMay("1.00");
      await postMay("0.50");
      const opened = await periodHttp(call).setStatus("2026-06", "open");
      expect(opened.body).toMatchObject({ accrualReversals: { posted: 1, pending: 0 } });
      expect(await turnoverOf(filename())).toBe(MAX);
      expect((await accrualHttp(call).page()).pendingCount).toBe(0);
    });
  });

  it("用例 8e: a second accrual fits when T + a₁ + 2a₂ is MAX, not one cent more", async () => {
    await serve(async (call) => {
      await fillTurnover(env, 1_000);
      expect((await periodHttp(call).setStatus("2026-06", "frozen")).status).toBe(200);
      const http = accrualHttp(call);
      const may = (name: string, amountMinor: number) =>
        accrualRequest({ name, period: "2026-05", amountMinor });
      await http.created(may("a1", 100), key());
      expectFxError(await http.create(may("a2", 401), key()), 409, {
        reason: "turnover_exceeded",
        field: "amountMinor",
      });
      await http.created(may("a2", 400), key());
      expect(await turnoverOf(filename())).toBe(MAX - 1_000 + 100 + 400);
    });
  });

  it("用例 8f: voiding releases the reserve in the same commit; 0.50 is still all that fits", async () => {
    await serve(async (call) => {
      const id = await pendingInMay(call);
      await accrualHttp(call).settled(id, "void", key());
      expect(await turnoverOf(filename())).toBe(MAX - 50);
      expect((await accrualHttp(call).page()).pendingCount).toBe(0);
      await refusedMay("1.00");
      await postMay("0.50");
      expect(await turnoverOf(filename())).toBe(MAX);
    });
  });
});
