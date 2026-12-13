// FG26-B (D1177) AC6 over the HTTP API: §5 automatic match, candidates, manual match and unmatch,
// the per-line match status of the detail, and §7's read-only reconciliation view.
import { BankStatementService } from "@erp/core/application";
import type { BankReconciliation } from "@erp/core/contracts/bank-matching";
import { describe, expect, it } from "vitest";
import { ledgerAccess, matchApi, statementsUrl, statusesOf } from "../support/bank-match-api.ts";
import { bankVouchers, marchVouchers, matchToday, matchTools } from "../support/bank-match-seed.ts";
import {
  idCounter,
  seedBankStatements,
  seedBankTemplate,
  sha256Hex,
} from "../support/bank-statement-seed.ts";
import { type Call, expectFxError, overApi, overServices } from "../support/fx-worker-api.ts";
import { useInventoryLedger } from "../support/inventory-ledger.ts";

const env = useInventoryLedger("erp-fg26b-http", seedBankTemplate);

/** The seeded March and April statements and a voucher poster sharing one id counter. */
async function seeded() {
  const nextId = idCounter();
  const { statementIds } = await seedBankStatements(env.store, { today: matchToday, nextId });
  const [march, april] = statementIds as [string, string];
  const overBank = (requests: (call: Call) => Promise<void>) => {
    const bankStatement = new BankStatementService(env.store, matchTools(nextId), sha256Hex);
    return overServices({ bankStatement }, requests);
  };
  return { march, april, overBank, vouchers: bankVouchers(env.store, nextId) };
}

const ledger = ledgerAccess(() => env.ledger.filename);
const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);

describe("FG26-B automatic match and candidates (AC6)", () => {
  it("pairs by reference, reports the ambiguous line, and lists candidates nearest first", async () => {
    const { march, overBank, vouchers } = await seeded();
    const v = await marchVouchers(vouchers);
    await overBank(async (call) => {
      const api = matchApi(call);
      expect(statusesOf(await api.lines(march))).toEqual([
        { lineNo: 1, status: "pending" },
        { lineNo: 2, status: "ambiguous" },
        { lineNo: 3, status: "noCandidate" },
      ]);
      expect(await api.ok(api.autoMatch(march))).toEqual({
        matched: 1,
        ambiguous: [2],
        contended: [],
      });
      expect(statusesOf(await api.lines(march))).toEqual([
        { lineNo: 1, status: "matched", rule: "reference", entryId: v.invoice, dayGap: 1 },
        { lineNo: 2, status: "ambiguous" },
        { lineNo: 3, status: "noCandidate" },
      ]);
      const gaps = (await api.candidates(march, 2)).map((item) => [item.entryId, item.dayGap]);
      expect(gaps).toEqual([
        [v.twoDays, 2],
        [v.threeDays, 3],
        [v.fourDays, 4],
      ]);
      expect(await api.candidates(march, 1)).toEqual([]);
      expect(await api.candidates(march, 3)).toEqual([]);
      expect(await api.ok(api.autoMatch(march))).toEqual({
        matched: 0,
        ambiguous: [2],
        contended: [],
      });
    });
  });
});

describe("FG26-B manual match and unmatch (AC6)", () => {
  it("refuses unequal, non-candidate and unconfirmed matches, and records a confirmed cross-period one", async () => {
    const { march, overBank, vouchers } = await seeded();
    const v = await marchVouchers(vouchers);
    const journals = ledger.journalCount();
    await overBank(async (call) => {
      const api = matchApi(call);
      await api.ok(api.autoMatch(march));
      expectFxError(await api.match(march, 3, v.threeDays), 400, { reason: "amount_mismatch" });
      for (const entryId of [v.bankFee, v.reversedFee, v.refundReversal, v.invoice])
        expectFxError(await api.match(march, 3, entryId), 409, { reason: "not_candidate" });
      expectFxError(await api.match(march, 2, v.fourDays), 400, {
        reason: "cross_period_unconfirmed",
      });
      const threeDays = await api.ok<{ id: string }>(api.match(march, 2, v.threeDays), 201);
      expect(threeDays).toMatchObject({ rule: "manual", entryId: v.threeDays, dayGap: 3 });
      expectFxError(await api.match(march, 2, v.twoDays), 409, { reason: "already_matched" });
      expect(await api.ok(api.unmatch(threeDays.id))).toEqual({ unmatched: true });
      expectFxError(await api.unmatch(threeDays.id), 409, { reason: "not_valid" });
      const fourDays = await api.ok<{ id: string }>(api.match(march, 2, v.fourDays, true), 201);
      expect(fourDays).toMatchObject({ entryId: v.fourDays, dayGap: 4 });
      const stored = ledger.read((db) =>
        db
          .prepare("SELECT day_gap,cross_period_confirmed,actor FROM bank_matches WHERE id=?")
          .get(fourDays.id),
      );
      expect(stored).toEqual({ day_gap: 4, cross_period_confirmed: 1, actor: "LOCAL" });
    });
    expect(ledger.journalCount()).toEqual(journals);
  });

  it("invalidates a match whose voucher is reversed and lets the line match its replacement", async () => {
    const { april, overBank, vouchers } = await seeded();
    const deposit = await vouchers.voucher("2026-04-14", 80_000, "deposit");
    await overBank(async (call) => {
      const api = matchApi(call);
      await api.ok(api.autoMatch(april));
      const [matched] = await api.lines(april);
      expect(matched).toMatchObject({ status: "matched", match: { rule: "amountDate" } });
      await vouchers.reverse(deposit, "2026-04-16");
      expect(statusesOf(await api.lines(april))).toEqual([{ lineNo: 1, status: "invalidated" }]);
      expectFxError(await api.unmatch(matched?.match?.id ?? ""), 409, { reason: "not_valid" });
      expectFxError(await api.match(april, 1, deposit), 409, { reason: "not_candidate" });
      const replacement = await vouchers.voucher("2026-04-20", 80_000, "deposit-2");
      expect(await api.candidates(april, 1)).toMatchObject([{ entryId: replacement, dayGap: 5 }]);
      await api.ok(api.match(april, 1, replacement, true), 201);
      expect(statusesOf(await api.lines(april))).toEqual([
        { lineNo: 1, status: "matched", rule: "manual", entryId: replacement, dayGap: 5 },
      ]);
    });
  });

  it("changes nothing on a voided or completed statement", async () => {
    const { march, april, overBank, vouchers } = await seeded();
    await vouchers.voucher("2026-03-01", 150_000, "INV-1001");
    const deposit = await vouchers.voucher("2026-04-14", 80_000, "deposit");
    await overBank(async (call) => {
      const api = matchApi(call);
      await api.ok(api.autoMatch(march));
      const [matched] = await api.lines(march);
      await api.ok(call("POST", `${statementsUrl}/${april}/void`, {}));
      expectFxError(await api.autoMatch(april), 409, { reason: "statement_voided" });
      expectFxError(await api.match(april, 1, deposit), 409, { reason: "statement_voided" });
      ledger.complete(march);
      expectFxError(await api.autoMatch(march), 409, { reason: "statement_completed" });
      expectFxError(await api.unmatch(matched?.match?.id ?? ""), 409, {
        reason: "statement_completed",
      });
    });
  });

  it("accepts the §7 April 8- and 19-day matches once ticked, and refuses a cent short", async () => {
    const { april, overBank, vouchers } = await seeded();
    const centShort = await vouchers.voucher("2026-04-15", 79_999, "short");
    const eightDays = await vouchers.voucher("2026-04-23", 80_000, "dep-8");
    const nineteenDays = await vouchers.voucher("2026-05-04", 80_000, "dep-19");
    await overBank(async (call) => {
      const api = matchApi(call);
      expectFxError(await api.match(april, 1, centShort), 400, { reason: "amount_mismatch" });
      expectFxError(await api.match(april, 1, eightDays), 400, {
        reason: "cross_period_unconfirmed",
      });
      const eight = await api.ok<{ id: string }>(api.match(april, 1, eightDays, true), 201);
      expect(eight).toMatchObject({ entryId: eightDays, dayGap: 8 });
      await api.ok(api.unmatch(eight.id));
      const nineteen = await api.ok(api.match(april, 1, nineteenDays, true), 201);
      expect(nineteen).toMatchObject({ entryId: nineteenDays, dayGap: 19 });
    });
  });

  it("pages the candidates nearest first so the 101st and beyond can be matched (§5)", async () => {
    const { april, overBank, vouchers } = await seeded();
    const sameDay = await vouchers.multiLine("2026-04-15", Array(101).fill(80_000), "bulk");
    const farthest = await vouchers.voucher("2026-04-25", 80_000, "dep-10");
    await overBank(async (call) => {
      const api = matchApi(call);
      const first = await api.candidatePage(april, 1);
      expect(first.items.map((item) => item.journalLineNo)).toEqual(range(1, 100));
      const second = await api.candidatePage(april, 1, first.nextCursor ?? "");
      expect(second.items.map((item) => [item.entryId, item.journalLineNo])).toEqual([
        [sameDay, 101],
        [farthest, 1],
      ]);
      expect(second.nextCursor).toBeNull();
      await api.ok(api.match(april, 1, farthest, true), 201);
    });
  });

  it("refuses to unmatch an adjustment or a correction: only reversal undoes them (reverse_required)", async () => {
    const { march, overBank, vouchers } = await seeded();
    const v = await marchVouchers(vouchers);
    const correction = await vouchers.bankEntry("2026-03-10", -1, "corr");
    const adjustment = ledger.adjustmentMatch({
      statementId: march,
      lineNo: 3,
      entryId: v.bankFee,
    });
    const corrected = ledger.adjustmentMatch(
      { statementId: march, lineNo: 2, entryId: correction },
      v.twoDays,
    );
    await overBank(async (call) => {
      const api = matchApi(call);
      for (const matchId of [adjustment, corrected])
        expectFxError(await api.unmatch(matchId), 409, { reason: "reverse_required" });
      expect(statusesOf(await api.lines(march)).slice(1)).toEqual([
        { lineNo: 2, status: "matched", rule: "correction", entryId: v.twoDays, dayGap: 0 },
        { lineNo: 3, status: "matched", rule: "adjustment", entryId: null, dayGap: 0 },
      ]);
    });
  });
});

describe("FG26-B reconciliation view (§7)", () => {
  it("reports the figures and pages the outstanding items through the worker", async () => {
    const { march, vouchers } = await seeded();
    await vouchers.voucher("2026-03-01", 150_000, "INV-1001");
    await vouchers.voucher("2026-03-12", -30_000, "rent-b");
    const outstanding = await vouchers.voucher("2026-03-06", -30_000, "rent-c");
    await vouchers.voucher("2026-04-02", -5_000, "fee");
    const sundry = await vouchers.multiLine("2026-03-15", Array(101).fill(100), "sundry");
    await overApi(env, async (call) => {
      const api = matchApi(call);
      expect((await api.reconciliation(march)).unmatchedLines).toEqual([1, 2, 3]);
      expect(await api.ok(api.autoMatch(march))).toEqual({
        matched: 3,
        ambiguous: [],
        contended: [],
      });
      const first = await api.reconciliation(march);
      expect(first).toMatchObject({
        bEnd: "1001.00",
        tOut: "-199.00",
        tAhead: "-50.00",
        difference: "0.00",
        unmatchedLines: [],
      });
      const keys = (page: BankReconciliation) => page.outstanding.map((line) => line.entryId);
      expect(keys(first)).toEqual([outstanding, ...Array(99).fill(sundry)]);
      const second = await api.reconciliation(march, first.nextCursor ?? "");
      expect(second.outstanding.map((line) => line.journalLineNo)).toEqual([100, 101]);
      expect(second.nextCursor).toBeNull();
    });
  });

  // The journal turnover cap keeps a posted ledger within ±MAX, so the route is driven by a stub;
  // the range check itself is unit-tested with `reconcileFigures` (core/test/bank-matching.test.ts).
  it("sends a figure beyond ±MAX as 422 amount_range (D1186)", async () => {
    const reconciliation = async () => ({ status: "invalid", reason: "amount_range" }) as const;
    const bankStatement = { reconciliation } as unknown as BankStatementService;
    await overServices({ bankStatement }, async (call) => {
      const reply = await call("GET", `${statementsUrl}/${idCounter()()}/reconciliation`);
      expectFxError(reply, 422, { reason: "amount_range" });
    });
  });
});
