// FX-10a/b: untimed raw reads of the bench ledger behind the AC5 and per-sample F2–F3 assertions.
import assert from "node:assert/strict";
import Database from "better-sqlite3";

const NET_BY_ACCOUNT = `SELECT account_code AS account, sum(debit_minor-credit_minor) AS net
  FROM journal_lines`;

export function ledgerProbe(filename: string) {
  const db = new Database(filename, { readonly: true });
  const all = (sql: string, ...params: unknown[]) => db.prepare(sql).all(...params);
  return {
    /** Nonzero GL, original-currency and U-bucket nets; equal before and after the scenarios. */
    balances: () => ({
      accounts: all(`${NET_BY_ACCOUNT} GROUP BY account_code HAVING net<>0 ORDER BY account_code`),
      currencies: all(`SELECT account, currency, sum(debit_txn_minor-credit_txn_minor) AS net
        FROM journal_line_currency GROUP BY account, currency HAVING net<>0
        ORDER BY account, currency`),
      unrealized: all(`SELECT item_id, pl_account, dimension_key, sum(amount_acc_minor) AS net
        FROM fx_unrealized_entries GROUP BY item_id, pl_account, dimension_key HAVING net<>0
        ORDER BY item_id, pl_account, dimension_key`),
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
  };
}
export type LedgerProbe = ReturnType<typeof ledgerProbe>;
