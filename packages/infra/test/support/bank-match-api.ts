// FG26-B HTTP helpers: the matching routes as typed calls, line statuses, and direct ledger access
// for the rows the B API cannot write yet (completion and BANK adjustments arrive with FG26-C).
import { randomUUID } from "node:crypto";
import Database from "better-sqlite3";
import type { BankStatementDetail } from "@erp/core/contracts/bank-statement";
import type { BankCandidates, BankReconciliation } from "@erp/core/contracts/bank-matching";
import { expect } from "vitest";
import { matchToday } from "./bank-match-seed.ts";
import type { Call } from "./fx-worker-api.ts";

export const companyUrl = "/api/v1/companies/DEFAULT";
export const statementsUrl = `${companyUrl}/bank-statements`;

export function matchApi(call: Call) {
  const ok = async <T>(reply: Promise<{ status: number; body: unknown }>, status = 200) => {
    const done = await reply;
    expect(done.status, JSON.stringify(done.body)).toBe(status);
    return done.body as T;
  };
  const autoMatch = (id: string) => call("POST", `${statementsUrl}/${id}/auto-match`, {});
  const candidatePage = (id: string, lineNo: number, cursor?: string) => {
    const query = cursor === undefined ? "" : `?cursor=${cursor}`;
    const url = `${statementsUrl}/${id}/lines/${lineNo}/candidates${query}`;
    return ok<BankCandidates>(call("GET", url));
  };
  const candidates = async (id: string, lineNo: number) => (await candidatePage(id, lineNo)).items;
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
  return { ok, autoMatch, candidatePage, candidates, match, unmatch, lines, reconciliation };
}

/** Each line's status and, when it has one, the rule, voucher and day gap of its match. */
export const statusesOf = (lines: BankStatementDetail["lines"]) =>
  lines.map(({ lineNo, status, match }) => ({
    lineNo,
    status,
    ...(match ? { rule: match.rule, entryId: match.entryId, dayGap: match.dayGap } : {}),
  }));

/** Where a BANK adjustment or correction match sits: its statement line and its BANK entry. */
interface AdjustmentAt {
  statementId: string;
  lineNo: number;
  entryId: string;
}

/** Reads and writes the ledger file directly, one connection per use; the file exists only once a test runs. */
export function ledgerAccess(filename: () => string) {
  function open<T>(use: (db: Database.Database) => T, readonly: boolean): T {
    const db = new Database(filename(), { readonly });
    try {
      return use(db);
    } finally {
      db.close();
    }
  }
  const read = <T>(use: (db: Database.Database) => T) => open(use, true);
  const journalCount = () =>
    read((db) => db.prepare("SELECT count(*) AS n FROM journal_entries").get());
  /** Marks a statement completed, as FG26-C's completion will. */
  const complete = (statementId: string) =>
    open((db) => {
      db.prepare(
        `INSERT INTO bank_statement_events(company_id,statement_id,seq,kind,b_end_minor,
           t_out_minor,t_ahead_minor,recorded_at) VALUES('DEFAULT',?,1,'completed',0,0,0,?)`,
      ).run(statementId, `${matchToday}T09:00:00.000Z`);
    }, false);
  /**
   * Records `entryId` as a BANK adjustment of the line and matches the line by it: an
   * `adjustment`, or a `correction` of `corrects` (FG26-C writes these through §6).
   */
  const adjustmentMatch = (at: AdjustmentAt, corrects?: string) =>
    open((db) => {
      db.prepare(
        `INSERT INTO bank_adjustments(company_id,id,statement_id,line_no,kind,counter_account,
           entry_id,fingerprint) VALUES('DEFAULT',?,?,?,?,'4000',?,?)`,
      ).run(
        randomUUID(),
        at.statementId,
        at.lineNo,
        corrects ? "correction" : "fee",
        at.entryId,
        "0".repeat(64),
      );
      const id = randomUUID();
      db.prepare(
        `INSERT INTO bank_matches(company_id,id,statement_id,line_no,journal_entry_id,
           journal_line_no,rule,adjustment_entry_id,day_gap,cross_period_confirmed,actor,created_at)
         VALUES('DEFAULT',?,?,?,?,?,?,?,0,0,'LOCAL',?)`,
      ).run(
        id,
        at.statementId,
        at.lineNo,
        corrects ?? null,
        corrects ? 1 : null,
        corrects ? "correction" : "adjustment",
        at.entryId,
        `${matchToday}T09:00:00.000Z`,
      );
      return id;
    }, false);
  /** Closes the DEFAULT company's `month`, as the period close does. */
  const closeMonth = (month: string) =>
    open((db) => {
      db.prepare("UPDATE periods SET status='closed' WHERE company_id='DEFAULT' AND month=?").run(
        month,
      );
    }, false);
  return { read, journalCount, complete, adjustmentMatch, closeMonth };
}
