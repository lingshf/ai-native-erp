// FG32-A (D1197) AC6, AC7 on the real ledger: §7 用例 8 and a deferred-revenue schedule, after which
// every schedule's posted amount equals the DEFER journals' movement on both of its accounts.
import { describe, expect, it } from "vitest";
import {
  deferralHttp,
  idCounter,
  scheduleRequest,
  useDeferralLedger,
} from "../support/deferral-schedule-http.ts";
import { deferralAccounts as acc } from "../support/deferral-schedule-seed.ts";
import { overApi } from "../support/fx-worker-api.ts";
import { withReadonly } from "../support/trade-ledger.ts";

const { env, sources } = useDeferralLedger("erp-fg32a-scenario");

/** Net debit minus credit of DEFER journal lines per account, optionally for one schedule only. */
const deferMovement = (filename: string, scheduleId = "") =>
  withReadonly(filename, (raw) => {
    const rows = raw
      .prepare(
        `SELECT l.account_code AS account, sum(l.debit_minor - l.credit_minor) AS net,
                count(DISTINCT e.id) AS entries
           FROM journal_lines l JOIN journal_entries e ON e.id = l.entry_id
          WHERE e.company_id = 'A' AND e.source_ref LIKE ?
          GROUP BY l.account_code`,
      )
      .all(`DEFER:${scheduleId}%`) as { account: string; net: number; entries: number }[];
    return new Map(rows.map((row) => [row.account, row]));
  });

describe("FG32-A schedules on the ledger (AC6, AC7)", () => {
  it("ties every schedule's posted amount to the DEFER movement on both its accounts", async () => {
    const key = idCounter(400);
    const ids = { prepaid: "", deferred: "" };
    const posted: number[] = [];
    await overApi(env, async (call) => {
      const http = deferralHttp(call, "A");
      ids.prepaid = await http.created(
        scheduleRequest(sources.A.prepaid, { totalMinor: 100_000 }),
        key(),
      );
      for (const [period, action] of [
        ["2026-01", "post"],
        ["2026-02", "post"],
        ["2026-02", "reverse"],
        ["2026-02", "post"],
        ["2026-03", "post"],
      ] as const)
        await http.posted(ids.prepaid, period, key(), action);
      ids.deferred = await http.created(
        scheduleRequest(sources.A.deferred, {
          kind: "deferred",
          method: "daily",
          totalMinor: 240_000,
          startDate: "2026-01-15",
          endDate: "2026-04-14",
          balanceAccount: acc.deferredRevenue,
          plAccount: acc.revenue,
        }),
        key(),
      );
      await http.posted(ids.deferred, "2026-01", key());
      await http.posted(ids.deferred, "2026-02", key());
      await http.posted(ids.deferred, "2026-02", key(), "reverse");
      for (const id of [ids.prepaid, ids.deferred])
        posted.push((await http.detail(id)).postedMinor);
    });
    const caseEight = await deferMovement(env.ledger.filename, ids.prepaid);
    expect(caseEight.get(acc.expense)).toMatchObject({ net: 100_000, entries: 5 });
    expect(caseEight.get(acc.prepaid)?.net).toBe(-100_000);
    const all = await deferMovement(env.ledger.filename);
    const net = (account: string) => all.get(account)?.net ?? 0;
    const [prepaidPosted = 0, deferredPosted = 0] = posted;
    expect(deferredPosted).toBeGreaterThan(0);
    expect([net(acc.expense), -net(acc.prepaid)]).toEqual([prepaidPosted, prepaidPosted]);
    expect([-net(acc.revenue), net(acc.deferredRevenue)]).toEqual([deferredPosted, deferredPosted]);
  });
});
