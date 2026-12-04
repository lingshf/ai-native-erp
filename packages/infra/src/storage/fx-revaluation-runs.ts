// FX-07: revaluation run history and object lines, keyset-paged (fx design §13.4).
import type { FxRevaluationLineRow, FxRevaluationRunView } from "@erp/core/application";
import type { Connection, Row } from "./types.ts";

type Db = Pick<Connection, "query">;
const amount = (value: unknown) => Number(value);

/** A run with the run that cancelled it and its journals in posting order. */
export const runSelect = `SELECT r.*,
  (SELECT c.run_id FROM fx_revaluation_runs c WHERE c.company_id=r.company_id AND c.cancels=r.run_id) cancelled_by,
  (SELECT json_group_array(journal_id) FROM (SELECT j.journal_id FROM fx_revaluation_journals j
    JOIN journal_entries e ON e.company_id=j.company_id AND e.id=j.journal_id
    WHERE j.company_id=r.company_id AND j.run_id=r.run_id ORDER BY e.sequence)) journal_ids
  FROM fx_revaluation_runs r WHERE r.company_id=?`;
export const runView = (row: Row): FxRevaluationRunView => ({
  runId: String(row.run_id),
  scope: row.scope as FxRevaluationRunView["scope"],
  revaluationDate: String(row.revaluation_date),
  accountingDate: String(row.accounting_date),
  boundarySequence: amount(row.boundary_sequence),
  cancels: row.cancels === null ? null : String(row.cancels),
  settingsRevision: amount(row.settings_revision),
  recordedAt: String(row.recorded_at),
  cancelledBy: row.cancelled_by === null ? null : String(row.cancelled_by),
  journalIds: JSON.parse(String(row.journal_ids)) as string[],
});
/** FX-13b (D828, D877): cancels count their target's lines; MATERIALIZED counts each target once. */
const withTotals = (page: string) => `WITH page AS (${page}),
  counted AS MATERIALIZED (SELECT t.run_id,(SELECT count(*) FROM fx_revaluation_lines l WHERE l.company_id=t.company_id
      AND l.run_id=t.run_id) object_count FROM (SELECT DISTINCT company_id,coalesce(cancels,run_id) run_id FROM page) t),
  posted AS (SELECT p.run_id,
      sum(iif(l.account_code=s.unrealized_gain,l.credit_minor-l.debit_minor,0)) gain_minor,
      sum(iif(l.account_code=s.unrealized_loss,l.debit_minor-l.credit_minor,0)) loss_minor
    FROM page p CROSS JOIN fx_revaluation_journals j ON j.company_id=p.company_id AND j.run_id=p.run_id
      CROSS JOIN fx_settings s ON s.company_id=p.company_id AND s.revision=p.settings_revision
      CROSS JOIN journal_lines l ON l.company_id=j.company_id AND l.entry_id=j.journal_id
    GROUP BY p.run_id)
  SELECT page.*,c.object_count,coalesce(t.gain_minor,0) gain_minor,coalesce(t.loss_minor,0) loss_minor FROM page
    JOIN counted c ON c.run_id=coalesce(page.cancels,page.run_id) LEFT JOIN posted t ON t.run_id=page.run_id
  ORDER BY page.recorded_at DESC,page.run_id DESC`;
const runListItem = (row: Row) => ({
  ...runView(row),
  objectCount: amount(row.object_count),
  gainMinor: amount(row.gain_minor),
  lossMinor: amount(row.loss_minor),
});
const lineView = (row: Row): FxRevaluationLineRow => ({
  objectKind: row.object_kind as FxRevaluationLineRow["objectKind"],
  objectId: String(row.object_id),
  currency: String(row.currency),
  balanceTxnMinor: amount(row.balance_txn_minor),
  validFrom: String(row.valid_from),
  version: amount(row.version),
  rateE8: amount(row.rate_e8),
  factor: amount(row.factor),
  targetAccMinor: amount(row.target_acc_minor),
  beforeAccMinor: amount(row.before_acc_minor),
  deltaAccMinor: amount(row.delta_acc_minor),
});
function page<T>(rows: readonly T[], limit: number, cursorOf: (row: T) => string) {
  const items = rows.slice(0, limit);
  return { items, nextCursor: rows.length > limit ? cursorOf(items[items.length - 1]) : null };
}

export async function runsPage(
  db: Db,
  company: string,
  scope: string | null,
  query: { readonly limit: number; readonly cursor?: string },
) {
  const after =
    query.cursor === undefined
      ? ""
      : `AND (r.recorded_at,r.run_id)<(SELECT recorded_at,run_id
    FROM fx_revaluation_runs WHERE company_id=r.company_id AND run_id=?)`;
  const rows = await db.query(
    withTotals(`${runSelect} ${scope === null ? "" : "AND r.scope=?"} ${after}
      ORDER BY r.recorded_at DESC,r.run_id DESC LIMIT ?`),
    [
      company,
      ...(scope === null ? [] : [scope]),
      ...(query.cursor === undefined ? [] : [query.cursor]),
      query.limit + 1,
    ],
  );
  return page(rows.map(runListItem), query.limit, (run) => run.runId);
}

export async function linesPage(
  db: Db,
  company: string,
  runId: string,
  query: { readonly limit: number; readonly cursor?: string },
) {
  const rows = await db.query(
    `SELECT * FROM fx_revaluation_lines WHERE company_id=? AND run_id=? AND object_id>?
      ORDER BY object_id LIMIT ?`,
    [company, runId, query.cursor ?? "", query.limit + 1],
  );
  return page(rows.map(lineView), query.limit, (line) => line.objectId);
}

/** AI-12 (D894): one run with its list totals (the same CTE as the list), or null. */
export async function runTotals(db: Db, company: string, runId: string) {
  const [row] = await db.query(withTotals(`${runSelect} AND r.run_id=?`), [company, runId]);
  return row === undefined ? null : runListItem(row);
}

/**
 * AI-12 (D894): a run's lines per currency and rate. A line's delta is in its balance direction;
 * debit-signed (accounts and debit-balance items as is, isDebitBalance), positive deltas are gain
 * and negative ones loss as a magnitude (domain/fx-revaluation.ts). A cancel run has no lines: it
 * reads its target's, gain and loss negated, counts not.
 */
export async function currencyTotals(db: Db, company: string, runId: string) {
  const rows = await db.query(
    `WITH signed AS (SELECT r.cancels,l.currency,l.rate_e8,l.factor,l.valid_from,l.version,
        iif(l.object_kind='item' AND (d.kind='invoice')<>(o.side='AR'),-1,1)*l.delta_acc_minor delta
      FROM fx_revaluation_runs r CROSS JOIN fx_revaluation_lines l
        ON l.company_id=r.company_id AND l.run_id=coalesce(r.cancels,r.run_id)
      LEFT JOIN open_items o ON l.object_kind='item' AND o.company_id=l.company_id AND o.item_id=l.object_id
      LEFT JOIN trade_item_sources d ON d.company_id=o.company_id AND d.item_id=o.item_id
      WHERE r.company_id=? AND r.run_id=?)
    SELECT currency,count(*) line_count,rate_e8,factor,valid_from,version,
      iif(cancels IS NULL,1,-1)*sum(iif(delta>0,delta,0)) gain_minor,
      iif(cancels IS NULL,1,-1)*sum(iif(delta<0,-delta,0)) loss_minor
    FROM signed
    GROUP BY currency,rate_e8,factor,valid_from,version
    ORDER BY currency,valid_from,version`,
    [company, runId],
  );
  return rows.map((row) => ({
    currency: String(row.currency),
    lineCount: amount(row.line_count),
    rateE8: amount(row.rate_e8),
    factor: amount(row.factor),
    validFrom: String(row.valid_from),
    version: amount(row.version),
    gainMinor: amount(row.gain_minor),
    lossMinor: amount(row.loss_minor),
  }));
}
