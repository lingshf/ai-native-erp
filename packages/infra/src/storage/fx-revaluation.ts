// FX-07 (fx design §7, §13.4): revaluation objects as of D, runs, lines and the guard read.
// Object reads are one statement per scope (set-based), whatever the number of items.
import type {
  FxRevaluationAccountRow,
  FxRevaluationItemRow,
  FxRevaluationLineRow,
  FxRevaluationRepository,
  FxRevaluationRunRow,
  FxRevaluationRows,
} from "@erp/core/application";
import { insertFxUnrealizedEntries, writer } from "./fx-amounts.ts";
import { accountingCurrencySql, assertFxItemSources } from "./fx-amounts-reads.ts";
import { linesPage, runSelect, runView, runsPage } from "./fx-revaluation-runs.ts";
import { projection } from "./trade-reporting-projection.ts";
import type { Connection } from "./types.ts";

type Db = Pick<Connection, "query">;
const amount = (value: unknown) => Number(value);

/** Foreign items open at `date`: the aged projection restricted to the non-accounting currencies. */
const openForeign = (company: string, date: string) =>
  projection(company, {}, date, date, {
    detail: false,
    where: `AND o.currency<>${accountingCurrencySql}`,
    whereValues: [company],
  });

async function fxRevaluationItems(db: Db, company: string, date: string) {
  await assertFxItemSources(db, company, date, {});
  const { sql, values } = openForeign(company, date);
  const rows = await db.query(
    `${sql} SELECT t.*,(SELECT json_group_array(json_array(s.dimension_key,s.remaining_gross_minor))
      FROM (SELECT * FROM trade_control_segments s WHERE s.company_id=t.company_id AND s.item_id=t.item_id
        AND s.remaining_gross_minor>0 ORDER BY s.dimension_key) s) segments
    FROM aged t WHERE t.balance_gross<>0 ORDER BY t.item_id`,
    values,
  );
  return rows.map(
    (row): FxRevaluationItemRow => ({
      itemId: String(row.item_id),
      currency: String(row.currency),
      side: row.side as FxRevaluationItemRow["side"],
      kind: row.kind as FxRevaluationItemRow["kind"],
      controlAccount: String(row.control_account),
      balanceTxnMinor: amount(row.balance_gross),
      balanceAccMinor: amount(row.balance_acc),
      segments: (JSON.parse(String(row.segments)) as [string, number][]).map(([key, minor]) => ({
        dimensionKey: key,
        remainingMinor: minor,
      })),
    }),
  );
}

async function fxRevaluationLaterItems(db: Db, company: string, date: string) {
  const { sql, values } = openForeign(company, date);
  const rows = await db.query(
    `${sql} SELECT t.item_id FROM aged t WHERE t.balance_gross<>0 AND (
      EXISTS(SELECT 1 FROM settlements p WHERE p.company_id=t.company_id AND p.item_id=t.item_id
        AND p.accounting_date>?)
      OR EXISTS(SELECT 1 FROM trade_action_items i JOIN trade_actions a
        ON a.company_id=i.company_id AND a.action_id=i.action_id
        WHERE i.company_id=t.company_id AND i.item_id=t.item_id AND a.accounting_date>?))
    ORDER BY t.item_id`,
    [...values, date, date],
  );
  return rows.map((row) => String(row.item_id));
}

/** Cash accounts registered in a foreign currency; balances are debit-positive up to `date`. */
async function fxRevaluationAccounts(db: Db, company: string, date: string) {
  const upTo = "e.company_id=x.company_id AND e.id=x.entry_id AND e.accounting_date<=?";
  const rows = await db.query(
    `SELECT * FROM (SELECT ac.account,ac.currency,
      (SELECT sum(x.debit_txn_minor-x.credit_txn_minor) FROM journal_line_currency x JOIN journal_entries e
        ON ${upTo} WHERE x.company_id=ac.company_id AND x.account=ac.account AND x.currency=ac.currency) txn,
      (SELECT sum(x.debit_minor-x.credit_minor) FROM journal_lines x JOIN journal_entries e
        ON ${upTo} WHERE x.company_id=ac.company_id AND x.account_code=ac.account) acc
    FROM account_currencies ac JOIN accounts a ON a.company_id=ac.company_id AND a.code=ac.account
    WHERE ac.company_id=? AND a.category='ASSET' AND a.report_group='cash'
      AND ac.currency<>${accountingCurrencySql}) WHERE acc IS NOT NULL ORDER BY account`,
    [date, date, company, company],
  );
  return rows.map(
    (row): FxRevaluationAccountRow => ({
      account: String(row.account),
      currency: String(row.currency),
      balanceTxnMinor: amount(row.txn ?? 0),
      balanceAccMinor: amount(row.acc),
    }),
  );
}

/** §7.4: objects with a journal after the boundary, walking only the journals after it. */
async function fxRevaluationInUse(db: Db, company: string, run: FxRevaluationRunRow) {
  const later = "e.company_id=l.company_id AND e.sequence>?";
  const used =
    run.scope === "items"
      ? `EXISTS(SELECT 1 FROM settlements p JOIN journal_entries e ON e.company_id=p.company_id
          AND e.id=p.journal_id WHERE p.company_id=l.company_id AND p.item_id=l.object_id AND ${later})
        OR EXISTS(SELECT 1 FROM journal_entries e JOIN trade_actions a ON a.company_id=e.company_id
          AND a.receipt_key=e.receipt_key JOIN trade_action_items i ON i.company_id=a.company_id
          AND i.action_id=a.action_id AND i.item_id=l.object_id WHERE ${later})`
      : `EXISTS(SELECT 1 FROM journal_entries e JOIN journal_lines x ON x.company_id=e.company_id
          AND x.entry_id=e.id AND x.account_code=l.object_id WHERE ${later})`;
  const boundary = run.boundarySequence;
  const values = run.scope === "items" ? [boundary, boundary] : [boundary];
  const rows = await db.query(
    `SELECT l.object_id FROM fx_revaluation_lines l WHERE l.company_id=? AND l.run_id=? AND (${used})
      ORDER BY l.object_id`,
    [company, run.runId, ...values],
  );
  return rows.map((row) => String(row.object_id));
}

async function fxRevaluationUnrealized(db: Db, company: string, runId: string) {
  const rows = await db.query(
    `SELECT * FROM fx_unrealized_entries WHERE company_id=? AND source_kind='revaluation' AND source_id=?
      ORDER BY item_id,pl_account,dimension_key`,
    [company, runId],
  );
  return rows.map((row) => ({
    itemId: String(row.item_id),
    plAccount: String(row.pl_account),
    dimensionKey: String(row.dimension_key),
    amountAccMinor: amount(row.amount_acc_minor),
  }));
}

/**
 * §7.3 guard: one read of the lines index joined to runs that still shape `date`'s as-of balances:
 * an effective run dated on or after `date`, or a cancelled one with D ≤ `date` < its cancel date C.
 */
async function fxRevaluedObjects(
  db: Db,
  company: string,
  date: string,
  objects: { readonly itemIds: readonly string[]; readonly accounts: readonly string[] },
) {
  const rows = await db.query(
    `SELECT l.object_id,max(r.revaluation_date) day FROM fx_revaluation_lines l
      JOIN fx_revaluation_runs r ON r.company_id=l.company_id AND r.run_id=l.run_id
      WHERE l.company_id=? AND ((l.object_kind='item' AND l.object_id IN (SELECT value FROM json_each(?)))
        OR (l.object_kind='account' AND l.object_id IN (SELECT value FROM json_each(?))))
        AND r.cancels IS NULL AND (SELECT CASE WHEN c.run_id IS NULL THEN r.revaluation_date>=?
          ELSE r.revaluation_date<=? AND c.accounting_date>? END
          FROM (SELECT NULL) LEFT JOIN fx_revaluation_runs c ON c.company_id=r.company_id
            AND c.cancels=r.run_id)
      GROUP BY l.object_id ORDER BY l.object_id`,
    [company, JSON.stringify(objects.itemIds), JSON.stringify(objects.accounts), date, date, date],
  );
  if (!rows.length) return null;
  const latest = rows.map((row) => String(row.day)).sort();
  return { objects: rows.map((row) => String(row.object_id)), date: latest[latest.length - 1] };
}

const insertRun = writer<FxRevaluationRunRow>("fx_revaluation_runs", [
  "runId",
  "scope",
  "revaluationDate",
  "accountingDate",
  "boundarySequence",
  "cancels",
  "settingsRevision",
  "recordedAt",
]);
type StoredLine = FxRevaluationLineRow & { runId: string; rateType: "closing" };
const insertLines = writer<StoredLine>("fx_revaluation_lines", [
  "runId",
  "objectKind",
  "objectId",
  "currency",
  "balanceTxnMinor",
  "rateType",
  "validFrom",
  "version",
  "rateE8",
  "factor",
  "targetAccMinor",
  "beforeAccMinor",
  "deltaAccMinor",
]);
const insertJournals = writer<{ runId: string; journalId: string }>("fx_revaluation_journals", [
  "runId",
  "journalId",
]);

async function insertFxRevaluation(db: Db, company: string, rows: FxRevaluationRows) {
  const { runId, accountingDate: effectiveDate } = rows.run;
  await insertRun(db, company, [rows.run]);
  await insertLines(
    db,
    company,
    rows.lines.map((line) => ({ ...line, runId, rateType: "closing" as const })),
  );
  await insertJournals(
    db,
    company,
    rows.journalIds.map((journalId) => ({ runId, journalId })),
  );
  const entries = rows.unrealized.map((row) => ({
    ...row,
    sourceKind: "revaluation" as const,
    sourceId: runId,
    effectiveDate,
  }));
  await insertFxUnrealizedEntries(db, company, entries);
}

export function fxRevaluationRepository(db: Db): FxRevaluationRepository {
  return {
    fxRevaluationItems: (company, date) => fxRevaluationItems(db, company, date),
    fxRevaluationLaterItems: (company, date) => fxRevaluationLaterItems(db, company, date),
    fxRevaluationAccounts: (company, date) => fxRevaluationAccounts(db, company, date),
    fxRevaluationScopeRuns: async (company, scope) =>
      (
        await db.query(`${runSelect} AND r.scope=? ORDER BY r.recorded_at,r.run_id`, [
          company,
          scope,
        ])
      ).map(runView),
    fxRevaluationRun: async (company, runId) => {
      const [row] = await db.query(`${runSelect} AND r.run_id=?`, [company, runId]);
      return row === undefined ? null : runView(row);
    },
    fxRevaluationRunsPage: (company, scope, query) => runsPage(db, company, scope, query),
    fxRevaluationLinesPage: (company, runId, query) => linesPage(db, company, runId, query),
    fxRevaluationInUse: (company, run) => fxRevaluationInUse(db, company, run),
    fxRevaluationUnrealized: (company, runId) => fxRevaluationUnrealized(db, company, runId),
    fxRevaluedObjects: (company, date, objects) => fxRevaluedObjects(db, company, date, objects),
    journalSequenceMax: async (company) => {
      const [row] = await db.query(
        "SELECT max(sequence) top FROM journal_entries WHERE company_id=?",
        [company],
      );
      return amount(row?.top ?? 0);
    },
    insertFxRevaluation: (company, rows) => insertFxRevaluation(db, company, rows),
  };
}
