import type { TradeQuoteRepository, TradeQuoteListSummaryRow } from "@erp/core/application";
import { int, str } from "./trade-document-rows.ts";
import { exactMinor } from "./trade-invoice-list-summary.ts";
import { quoteRowsSql } from "./trade-quotes.ts";
import type { Connection, Row } from "./types.ts";

const statuses = ["open", "expired", "converted"] as const;
const statusSums = statuses
  .map(
    (status) =>
      `sum(status='${status}') ${status}_count,` +
      `sum(CASE WHEN status='${status}' THEN gross_minor ELSE 0 END) ${status}_gross`,
  )
  .join(",");
/**
 * `quoteStatus` in SQL: converted when a conversion row exists, otherwise expired once the
 * business day (the parameter) is past `valid_until`. Both are `YYYY-MM-DD`, so comparing the
 * strings is the domain's `day > quote.validUntil`; the last valid day is still open.
 */
const statusColumn =
  ",CASE WHEN c.order_id IS NOT NULL THEN 'converted' WHEN ? > q.valid_until THEN 'expired' ELSE 'open' END AS status";

/**
 * AI-20 (D1032): all the company's quotes grouped by currency in ONE statement. The inner select
 * is the list page's own per-quote rows from the first cursor on, without order or limit (same
 * FROM, same primary keys), plus each quote's status on `day`; quote and order numbers never leave
 * it.
 */
export function tradeQuoteListSummaryStatement(
  company: string,
  day: string,
): { readonly sql: string; readonly values: readonly string[] } {
  // The status parameter sits in the select list, before the company in WHERE. The list page's own
  // cursor condition with the empty cursor keeps the planner walking quotes by primary key, as the
  // list does (AC4); without it SQLite drives from the lines table instead.
  const quotes = quoteRowsSql({ columns: statusColumn, where: " AND q.quote_id>?" });
  const sql = `SELECT currency,count(*) quote_count,sum(ai_filled) ai_filled_count,
  sum(line_count) line_count,sum(net_minor) net,sum(tax_minor) tax,sum(gross_minor) gross,
  ${statusSums}
FROM (${quotes})
GROUP BY currency ORDER BY currency`;
  return { sql, values: [day, company, ""] };
}

function summaryRow(row: Row): TradeQuoteListSummaryRow {
  return {
    currency: str(row.currency),
    quoteCount: int(row.quote_count),
    aiFilledCount: int(row.ai_filled_count),
    lineCount: int(row.line_count),
    netMinor: exactMinor(row.net),
    taxMinor: exactMinor(row.tax),
    grossMinor: exactMinor(row.gross),
    openCount: int(row.open_count),
    expiredCount: int(row.expired_count),
    convertedCount: int(row.converted_count),
    openGrossMinor: exactMinor(row.open_gross),
    expiredGrossMinor: exactMinor(row.expired_gross),
    convertedGrossMinor: exactMinor(row.converted_gross),
  };
}

export function tradeQuoteListSummaries(
  db: Pick<Connection, "query">,
): Pick<TradeQuoteRepository, "tradeQuoteListSummary"> {
  return {
    async tradeQuoteListSummary(company, day) {
      const statement = tradeQuoteListSummaryStatement(company, day);
      return (await db.query(statement.sql, statement.values)).map(summaryRow);
    },
  };
}
