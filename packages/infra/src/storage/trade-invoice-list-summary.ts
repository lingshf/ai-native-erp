import type {
  TradeDocumentRepository,
  TradeInvoiceListFilter,
  TradeInvoiceListSummaryRow,
} from "@erp/core/application";
import { StorageError } from "@erp/core/application/storage";
import { int, str } from "./trade-document-rows.ts";
import { invoiceAiFilled, invoiceListRange } from "./trade-document-invoices.ts";
import { ageingBucketSql, ageingDaysSql } from "./trade-reporting-projection.ts";
import type { Connection, Row } from "./types.ts";

const bucketColumns = [
  ["notDue", "not_due"],
  ["overdue1_30", "overdue1_30"],
  ["overdue31_60", "overdue31_60"],
  ["overdue61_90", "overdue61_90"],
  ["overdue91Plus", "overdue91_plus"],
] as const;
const bucketSums = bucketColumns
  .map(
    ([bucket, column]) => `sum(CASE WHEN bucket='${bucket}' THEN remaining ELSE 0 END) ${column}`,
  )
  .join(",");

/**
 * AI-18 (D1021): the invoice list under `filter` grouped by side and currency in ONE statement.
 * The innermost select is the list's own range (`invoiceListRange`, same index) with its
 * `invoiceAiFilled` probe; each invoice joins its open item by primary key. Overdue days and the
 * five buckets are the trade report's own fragments (`kind` is always an invoice here). The
 * schema's CHECK keeps `remaining_gross_minor` above 0 exactly when the item is `open`, so its sum
 * is the open remaining and the buckets split it exactly. The only `?` before the range is `day`.
 */
export function tradeInvoiceListSummaryStatement(
  company: string,
  filter: TradeInvoiceListFilter,
  day: string,
): { readonly sql: string; readonly values: readonly (string | number)[] } {
  const range = invoiceListRange(company, filter);
  const sql = `SELECT side,currency,count(*) invoice_count,sum(ai_filled) ai_filled_count,
  sum(gross_minor) gross,sum(status='open') open_count,sum(status='settled') settled_count,
  sum(status='cancelled') cancelled_count,
  sum(CASE WHEN status='cancelled' THEN gross_minor ELSE 0 END) cancelled_gross,
  sum(remaining) remaining,${bucketSums}
FROM (SELECT *,${ageingBucketSql} FROM (
  SELECT d.side,d.currency,d.gross_minor,d.ai_filled,o.status,o.remaining_gross_minor remaining,
    'invoice' kind,${ageingDaysSql}
  FROM (SELECT company_id,document_id,side,currency,gross_minor,${invoiceAiFilled} ${range.sql}) d
  JOIN open_items o ON o.company_id=d.company_id AND o.item_id=d.document_id))
GROUP BY side,currency ORDER BY side,currency`;
  return { sql, values: [day, ...range.values] };
}

/** A summed amount kept exact: the production connection answers bigint, never cut to number. */
export function exactMinor(value: unknown): bigint {
  if (typeof value === "bigint") return value;
  if (typeof value === "number" && Number.isSafeInteger(value)) return BigInt(value);
  throw new StorageError("STORAGE_FAILURE");
}

function summaryRow(row: Row): TradeInvoiceListSummaryRow {
  return {
    side: str(row.side) as TradeInvoiceListSummaryRow["side"],
    currency: str(row.currency),
    invoiceCount: int(row.invoice_count),
    aiFilledCount: int(row.ai_filled_count),
    grossMinor: exactMinor(row.gross),
    openCount: int(row.open_count),
    settledCount: int(row.settled_count),
    cancelledCount: int(row.cancelled_count),
    cancelledGrossMinor: exactMinor(row.cancelled_gross),
    remainingMinor: exactMinor(row.remaining),
    notDueMinor: exactMinor(row.not_due),
    overdue1_30Minor: exactMinor(row.overdue1_30),
    overdue31_60Minor: exactMinor(row.overdue31_60),
    overdue61_90Minor: exactMinor(row.overdue61_90),
    overdue91PlusMinor: exactMinor(row.overdue91_plus),
  };
}

export function tradeInvoiceListSummaries(
  db: Pick<Connection, "query">,
): Pick<TradeDocumentRepository, "tradeInvoiceListSummary"> {
  return {
    async tradeInvoiceListSummary(company, filter, day) {
      const statement = tradeInvoiceListSummaryStatement(company, filter, day);
      return (await db.query(statement.sql, statement.values)).map(summaryRow);
    },
  };
}
