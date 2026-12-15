// FG32-B §4 on the real ledger: what A and R post (用例 1b, 2, 4), that the general journal
// correction cannot touch them (用例 10) and that a preview writes nothing (用例 11).
import { describe, expect, it } from "vitest";
import { JournalService } from "@erp/core/application";
import type { AccrualEntryView, AccrualPreviewResult } from "@erp/core/contracts/accrual";
import { journalTools } from "../../src/storage/journals.ts";
import {
  accrualCounts,
  accrualHttp,
  accrualRequest,
  accrualServices,
  revenueRequest,
  turnoverOf,
  useAccrualLedger,
} from "../support/accrual-http.ts";
import { accrualAccounts as acc } from "../support/accrual-seed.ts";
import { idCounter } from "../support/deferral-schedule-http.ts";
import { postSourceJournal, twoLines } from "../support/deferral-schedule-seed.ts";
import { type Call, overServices } from "../support/fx-worker-api.ts";
import type { InventoryTestLedger } from "../support/inventory-ledger.ts";
import { withReadonly } from "../support/trade-ledger.ts";

const key = idCounter(400);
/** The ledger's write sequence; a preview rolls back, so it does not move. */
const writeSequence = (env: InventoryTestLedger) =>
  withReadonly(env.ledger.filename, (raw) =>
    raw.prepare("SELECT value FROM write_seq").pluck().get(),
  );
const manualKey = idCounter(8500);

interface PostedLine {
  readonly account: string;
  readonly debitMinor: number;
  readonly creditMinor: number;
}
/** The date and lines `journal_entries` / `journal_lines` hold for one journal, in line order. */
const postedEntry = (env: InventoryTestLedger, entryId: string) =>
  withReadonly(env.ledger.filename, (raw) => ({
    date: raw
      .prepare("SELECT accounting_date FROM journal_entries WHERE id=?")
      .pluck()
      .get(entryId) as string,
    lines: raw
      .prepare(
        `SELECT account_code AS account, debit_minor AS debitMinor, credit_minor AS creditMinor
         FROM journal_lines WHERE entry_id=? ORDER BY line_no`,
      )
      .all(entryId) as PostedLine[],
  }));
/** An account's net debit (debit − credit) per month, over every posted journal. */
const netByMonth = (env: InventoryTestLedger, account: string) =>
  withReadonly(env.ledger.filename, (raw) =>
    Object.fromEntries(
      (
        raw
          .prepare(
            `SELECT period, sum(debit_minor) - sum(credit_minor) AS net FROM journal_lines
             WHERE account_code=? GROUP BY period ORDER BY period`,
          )
          .all(account) as { period: string; net: number }[]
      ).map((row) => [row.period, row.net]),
    ),
  );
const shownLines = (view: AccrualEntryView) =>
  view.lines.map(({ account, debitMinor, creditMinor }) => ({ account, debitMinor, creditMinor }));

/** Confirms `request` and returns the posted A and the R that settled it. */
async function postedPair(env: InventoryTestLedger, call: Call, request = accrualRequest()) {
  const http = accrualHttp(call);
  const detail = await http.detail(await http.created(request, key()));
  expect(detail.status).toBe("reversed");
  return {
    accrual: await postedEntry(env, detail.accrualEntryId),
    reversal: await postedEntry(env, detail.settlement?.entryId ?? ""),
  };
}
const line = (account: string, debitMinor: number, creditMinor: number) => ({
  account,
  debitMinor,
  creditMinor,
});

describe("FG32-B posted pairs (D1208)", () => {
  const env = useAccrualLedger("erp-fg32b-ledger");
  const serve = (requests: (call: Call) => Promise<void>) =>
    overServices(accrualServices(env), requests);

  it("用例 1, 1b: the invoice's 1,250.00 in February leaves 50.00 there and 1,200.00 in January", async () => {
    await serve(async (call) => {
      const pair = await postedPair(env, call);
      expect(pair.accrual).toEqual({
        date: "2026-01-31",
        lines: [line(acc.electricity, 120_000, 0), line(acc.accruedExpenses, 0, 120_000)],
      });
      expect(pair.reversal).toEqual({
        date: "2026-02-01",
        lines: [line(acc.electricity, 0, 120_000), line(acc.accruedExpenses, 120_000, 0)],
      });
      const invoice = twoLines(acc.electricity, acc.accountsPayable, "1250.00");
      await postSourceJournal(env.ledger.journals, "A", manualKey, "2026-02-15", invoice);
      expect(await netByMonth(env, acc.electricity)).toEqual({
        "2026-01": 120_000,
        "2026-02": 5_000,
      });
      const accrued = Object.values(await netByMonth(env, acc.accruedExpenses));
      expect(accrued.reduce((sum, net) => sum + net, 0)).toBe(0);
    });
  });

  it("用例 2: interest income accrued on 2026-03-31 is reversed on 2026-04-01", async () => {
    await serve(async (call) => {
      const pair = await postedPair(env, call, revenueRequest());
      expect(pair.accrual).toEqual({
        date: "2026-03-31",
        lines: [line(acc.interestReceivable, 80_000, 0), line(acc.interestIncome, 0, 80_000)],
      });
      expect(pair.reversal).toEqual({
        date: "2026-04-01",
        lines: [line(acc.interestReceivable, 0, 80_000), line(acc.interestIncome, 80_000, 0)],
      });
    });
  });

  it("用例 4: February ends on the 28th in 2026", async () => {
    await serve(async (call) => {
      const pair = await postedPair(env, call, accrualRequest({ period: "2026-02" }));
      expect([pair.accrual.date, pair.reversal.date]).toEqual(["2026-02-28", "2026-03-01"]);
    });
  });

  it("用例 10: the general correction reverse refuses both A and R and posts nothing", async () => {
    await serve(async (call) => {
      const http = accrualHttp(call);
      const detail = await http.detail(await http.created(accrualRequest(), key()));
      const journals = new JournalService(env.store, journalTools);
      const before = await accrualCounts(env.ledger.filename);
      for (const originalId of [detail.accrualEntryId, detail.settlement?.entryId ?? ""]) {
        const reverse = {
          id: journalTools.id(),
          revision: 0,
          sourceRef: "MANUAL-REVERSE-ACCRUE",
          date: "2026-02-10",
          memo: "Manual reversal",
          kind: "normal",
          operation: "reverse",
          originalId,
          headerDimensions: {},
          lines: [],
        } as const;
        await expect(journals.preview("A", reverse)).rejects.toMatchObject({
          issue: { path: "originalId", rule: "source" },
        });
      }
      expect(await accrualCounts(env.ledger.filename)).toEqual(before);
    });
  });

  it("用例 11: a preview changes no table, seal or write sequence; the confirm posts what it showed", async () => {
    await serve(async (call) => {
      const http = accrualHttp(call);
      const state = async () => ({
        counts: await accrualCounts(env.ledger.filename),
        turnover: await turnoverOf(env.ledger.filename),
        sequence: await writeSequence(env),
      });
      const before = await state();
      const shown = (await http.preview(accrualRequest())).body as AccrualPreviewResult;
      expect(await state()).toEqual(before);
      if (shown.status !== "ok" || !shown.preview.reversal) throw new Error("expected a pair");
      const pair = await postedPair(env, call);
      const { accrual, reversal } = shown.preview;
      expect(pair.accrual).toEqual({ date: accrual.date, lines: shownLines(accrual) });
      expect(pair.reversal).toEqual({ date: reversal.date, lines: shownLines(reversal) });
    });
  });
});

describe("FG32-B leap year (用例 4)", () => {
  const env = useAccrualLedger("erp-fg32b-leap", 2028);

  it("A falls on 2028-02-29 and R on 2028-03-01", async () => {
    await overServices(accrualServices(env), async (call) => {
      const pair = await postedPair(env, call, accrualRequest({ period: "2028-02" }));
      expect([pair.accrual.date, pair.reversal.date]).toEqual(["2028-02-29", "2028-03-01"]);
    });
  });
});
