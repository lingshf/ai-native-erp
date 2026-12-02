import type { SegmentMovement, SegmentsRepository } from "@erp/core/application";
import type { Connection } from "./types.ts";

// FAMA-06 (D862): one month's income-statement movement by dimension value. Driven from the
// company's revenue and expense accounts so the existing (company, account, period) report index
// serves the line lookup; closing entries are left out. Only reads; no migration.
const excludeClosing = `l.entry_id NOT IN
  (SELECT journal_id FROM period_closing_journals WHERE company_id=?)`;
const movementsSql = `SELECT json_extract(l.dimensions,?) AS value,a.category,
  sum(l.debit_minor) AS debit,sum(l.credit_minor) AS credit
  FROM accounts a CROSS JOIN journal_lines l INDEXED BY journal_lines_report_totals
    ON l.company_id=a.company_id AND l.account_code=a.code AND l.period=?
  WHERE a.company_id=? AND a.category IN ('REVENUE','EXPENSE') AND ${excludeClosing}
  GROUP BY 1,2`;
const valueSql = `SELECT coalesce(sum(l.debit_minor-l.credit_minor),0) AS net
  FROM journal_lines l INDEXED BY journal_lines_report_totals
  WHERE l.company_id=? AND l.account_code=? AND l.period=? AND json_extract(l.dimensions,?)=?
    AND ${excludeClosing}`;

/** A JSON path for a validated dimension code (`^[A-Z][A-Z0-9_]*$`, never user text unchecked). */
const path = (dimension: string) => `$."${dimension}"`;
const big = (value: unknown) => BigInt((value ?? 0) as number | bigint);

export function segmentsRepository(db: Pick<Connection, "query">): SegmentsRepository {
  return {
    async segmentMovements(company, month, dimension) {
      const rows = await db.query(movementsSql, [path(dimension), month, company, company]);
      return rows.map(
        (row): SegmentMovement => ({
          value: typeof row.value === "string" && row.value ? row.value : null,
          category: row.category as SegmentMovement["category"],
          debitMinor: big(row.debit),
          creditMinor: big(row.credit),
        }),
      );
    },
    async valueMovement(company, month, account, dimension, value) {
      const [row] = await db.query(valueSql, [
        company,
        account,
        month,
        path(dimension),
        value,
        company,
      ]);
      return big(row?.net);
    },
  };
}
