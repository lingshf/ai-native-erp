// FG26-B (D1177) AC6 over the HTTP API: §5 automatic match, candidates, manual match and unmatch,
// the per-line match status of the detail, and §7's read-only reconciliation view.
import Database from "better-sqlite3";
import { BankStatementService } from "@erp/core/application";
import type { BankStatementDetail } from "@erp/core/contracts/bank-statement";
import type { BankCandidates, BankReconciliation } from "@erp/core/contracts/bank-matching";
import { describe, expect, it } from "vitest";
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
const companyUrl = "/api/v1/companies/DEFAULT";
const statementsUrl = `${companyUrl}/bank-statements`;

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

function matchApi(call: Call) {
  const ok = async <T>(reply: Promise<{ status: number; body: unknown }>, status = 200) => {
    const done = await reply;
    expect(done.status, JSON.stringify(done.body)).toBe(status);
    return done.body as T;
  };
  const autoMatch = (id: string) => call("POST", `${statementsUrl}/${id}/auto-match`, {});
  const candidates = async (id: string, lineNo: number) => {
    const url = `${statementsUrl}/${id}/lines/${lineNo}/candidates`;
    return (await ok<BankCandidates>(call("GET", url))).items;
  };
  const match = (statementId: string, lineNo: number, entryId: string, confirm?: boolean) =>
    call("POST", `${companyUrl}/bank-matches`, {
      statementId,
      lineNo,
      entryId,
      journalLineNo: 1,
      ...(confirm === undefined ? {} : { confirmCrossPeriod: confirm }),
    });
  const unmatch = (matchId: string) =>
    call("POST", `${companyUrl}/bank-matches/${matchId}/unmatch`, {});
  const lines = async (id: string) =>
    (await ok<BankStatementDetail>(call("GET", `${statementsUrl}/${id}`))).lines;
  const reconciliation = (id: string, cursor?: string) => {
    const query = cursor === undefined ? "" : `?cursor=${cursor}`;
    return ok<BankReconciliation>(call("GET", `${statementsUrl}/${id}/reconciliation${query}`));
  };
  return { ok, autoMatch, candidates, match, unmatch, lines, reconciliation };
}
/** Each line's status and, when it has one, the rule, voucher and day gap of its match. */
const statusesOf = (lines: BankStatementDetail["lines"]) =>
  lines.map(({ lineNo, status, match }) => ({
    lineNo,
    status,
    ...(match ? { rule: match.rule, entryId: match.entryId, dayGap: match.dayGap } : {}),
  }));

function readLedger<T>(read: (db: Database.Database) => T): T {
  const db = new Database(env.ledger.filename, { readonly: true });
  try {
    return read(db);
  } finally {
    db.close();
  }
}
const journalCount = () =>
  readLedger((db) => db.prepare("SELECT count(*) AS n FROM journal_entries").get());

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
    const journals = journalCount();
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
      const stored = readLedger((db) =>
        db
          .prepare("SELECT day_gap,cross_period_confirmed,actor FROM bank_matches WHERE id=?")
          .get(fourDays.id),
      );
      expect(stored).toEqual({ day_gap: 4, cross_period_confirmed: 1, actor: "LOCAL" });
    });
    expect(journalCount()).toEqual(journals);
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
      const db = new Database(env.ledger.filename);
      try {
        db.prepare(
          `INSERT INTO bank_statement_events(company_id,statement_id,seq,kind,b_end_minor,
             t_out_minor,t_ahead_minor,recorded_at) VALUES('DEFAULT',?,1,'completed',0,0,0,?)`,
        ).run(march, `${matchToday}T09:00:00.000Z`);
      } finally {
        db.close();
      }
      expectFxError(await api.autoMatch(march), 409, { reason: "statement_completed" });
      expectFxError(await api.unmatch(matched?.match?.id ?? ""), 409, {
        reason: "statement_completed",
      });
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
