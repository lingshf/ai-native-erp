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
    `${runSelect} ${scope === null ? "" : "AND r.scope=?"} ${after}
      ORDER BY r.recorded_at DESC,r.run_id DESC LIMIT ?`,
    [
      company,
      ...(scope === null ? [] : [scope]),
      ...(query.cursor === undefined ? [] : [query.cursor]),
      query.limit + 1,
    ],
  );
  return page(rows.map(runView), query.limit, (run) => run.runId);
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
