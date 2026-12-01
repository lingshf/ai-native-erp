// FX-10a/b: untimed raw reads of the bench ledger behind the AC5 and per-sample F2–F4 assertions.
import assert from "node:assert/strict";
import Database from "better-sqlite3";

const NET_BY_ACCOUNT = `SELECT account_code AS account, sum(debit_minor-credit_minor) AS net
  FROM journal_lines`;

export function ledgerProbe(filename: string) {
  const db = new Database(filename, { readonly: true });
  const all = (sql: string, ...params: unknown[]) => db.prepare(sql).all(...params);
  /** Nonzero U-bucket nets per item, P&L account and dimension key. */
  const unrealized = () =>
    all(`SELECT item_id, pl_account, dimension_key, sum(amount_acc_minor) AS net
      FROM fx_unrealized_entries GROUP BY item_id, pl_account, dimension_key HAVING net<>0
      ORDER BY item_id, pl_account, dimension_key`);
  return {
    unrealized,
    /** Nonzero GL, original-currency and U-bucket nets; equal before and after the scenarios. */
    balances: () => ({
      accounts: all(`${NET_BY_ACCOUNT} GROUP BY account_code HAVING net<>0 ORDER BY account_code`),
      currencies: all(`SELECT account, currency, sum(debit_txn_minor-credit_txn_minor) AS net
        FROM journal_line_currency GROUP BY account, currency HAVING net<>0
        ORDER BY account, currency`),
      unrealized: unrealized(),
    }),
    currencyLines: (entryId: string) =>
      Number(
        db
          .prepare("SELECT count(*) FROM journal_line_currency WHERE entry_id=?")
          .pluck()
          .get(entryId),
      ),
    /** The item is cancelled with nothing left: no remaining gross, no U, and its posting and
     * cancellation entries net to zero on every account. */
    assertCancelled: (itemId: string, entryIds: readonly string[]) => {
      assert.deepEqual(
        db
          .prepare(
            "SELECT status, remaining_gross_minor AS remaining FROM open_items WHERE item_id=?",
          )
          .get(itemId),
        { status: "cancelled", remaining: 0 },
      );
      const marks = entryIds.map(() => "?").join();
      const entries = `${NET_BY_ACCOUNT} WHERE entry_id IN (${marks}) GROUP BY account_code`;
      assert.deepEqual(all(`${entries} HAVING net<>0`, ...entryIds), [], "zero item balance");
      const u = "SELECT count(*) FROM fx_unrealized_entries WHERE item_id=?";
      assert.equal(Number(db.prepare(u).pluck().get(itemId)), 0, "no U bucket left");
    },
    close: () => db.close(),
    /** The item's current revision, which each settlement and each reversal bumps. */
    itemRevision: (itemId: string) =>
      Number(db.prepare("SELECT revision FROM open_items WHERE item_id=?").pluck().get(itemId)),
    /** H₀: the item's gross accounting amount at its booking rate. */
    heldGross: (itemId: string) =>
      Number(
        db
          .prepare("SELECT gross_acc_minor FROM fx_item_amounts WHERE item_id=?")
          .pluck()
          .get(itemId),
      ),
    /** The raw facts of one revaluation run's journals and U rows behind F4's D772 checks. */
    revaluationRun: (runId: string, journalIds: readonly string[], control: string) =>
      revaluationRunFacts(db, runId, journalIds, control),
  };
}
export type LedgerProbe = ReturnType<typeof ledgerProbe>;

type RevaluationUnit = {
  entryId: string;
  dimensions: string;
  lines: number;
  controlLines: number;
  plLines: number;
  controlNet: number;
  plNet: number;
};

function revaluationRunFacts(
  db: Database.Database,
  runId: string,
  journalIds: readonly string[],
  control: string,
) {
  const lines = `FROM journal_lines WHERE entry_id IN (${journalIds.map(() => "?").join()})`;
  const sum = (sql: string, ...params: unknown[]) =>
    Number(
      db
        .prepare(sql)
        .pluck()
        .get(...journalIds, ...params) ?? 0,
    );
  const journals = db
    .prepare(`SELECT entry_id AS entryId, count(*) AS lines, sum(debit_minor) AS debit,
      sum(credit_minor) AS credit ${lines} GROUP BY entry_id`)
    .all(...journalIds) as { entryId: string; lines: number; debit: number; credit: number }[];
  const unrealized = `SELECT sum(amount_acc_minor) FROM fx_unrealized_entries
    WHERE source_kind='revaluation' AND source_id=?`;
  return {
    journals,
    controlLines: sum(`SELECT count(*) ${lines} AND account_code=?`, control),
    controlKeys: sum(`SELECT count(DISTINCT dimensions) ${lines} AND account_code=?`, control),
    controlNet: sum(`SELECT sum(debit_minor-credit_minor) ${lines} AND account_code=?`, control),
    /** Credit-positive net of `account` over the run's journals. */
    creditNet: (account: string) =>
      sum(`SELECT sum(credit_minor-debit_minor) ${lines} AND account_code=?`, account),
    lineCount: (account: string) => sum(`SELECT count(*) ${lines} AND account_code=?`, account),
    /** D772 units: the run's lines grouped by journal and dimensions, with the control and
     * `pl` line counts and their nets (control debit-positive, `pl` credit-positive). */
    units: (pl: string) =>
      db
        .prepare(`SELECT entry_id AS entryId, dimensions, count(*) AS lines,
          sum(account_code=?) AS controlLines, sum(account_code=?) AS plLines,
          sum(CASE WHEN account_code=? THEN debit_minor-credit_minor ELSE 0 END) AS controlNet,
          sum(CASE WHEN account_code=? THEN credit_minor-debit_minor ELSE 0 END) AS plNet
          ${lines} GROUP BY entry_id, dimensions ORDER BY dimensions`)
        .all(control, pl, control, pl, ...journalIds) as RevaluationUnit[],
    unrealizedNet: Number(db.prepare(unrealized).pluck().get(runId) ?? 0),
  };
}
