import type { TradeQuoteRepository } from "@erp/core/application";
import type { TradeQuote, TradeQuoteSummary } from "@erp/core/domain";
import { int, optional, orderLineRow, str } from "./trade-document-rows.ts";
import { aiFilled, aiFilledColumn } from "./ai-origins.ts";
import type { Connection, Row } from "./types.ts";

type Query = Pick<Connection, "query">;

// QUO-01: the conversion row, when present, gives the quote its orderId.
const quoteWithOrder =
  "trade_quotes q LEFT JOIN trade_quote_conversions c ON c.company_id=q.company_id AND c.quote_id=q.quote_id";
/**
 * One row per quote of the company with its order, AI mark and line totals, shared by the list
 * page and the AI-20 summary (D1032) so both read the same quotes the same way. Quotes always have
 * 1–100 lines, so the inner join keeps every quote. `columns` are appended to the select list and
 * `where` follows `q.company_id=?`.
 */
export const quoteRowsSql = ({ columns = "", where = "" }) =>
  `SELECT q.*,c.order_id,${aiFilledColumn("tradeQuote", "q.company_id", "q.quote_id")},count(*) AS line_count,sum(l.net_minor) AS net_minor,sum(l.tax_minor) AS tax_minor,sum(l.gross_minor) AS gross_minor${columns} FROM ${quoteWithOrder} JOIN trade_quote_lines l ON l.company_id=q.company_id AND l.quote_id=q.quote_id WHERE q.company_id=?${where} GROUP BY q.quote_id`;
// One statement per page; parameters are (company, cursor or "", limit + 1).
export const quotePageSql = `${quoteRowsSql({ where: " AND q.quote_id>?" })} ORDER BY q.quote_id LIMIT ?`;

function quoteHeaderRow(
  row: Row,
): Omit<TradeQuoteSummary, "lineCount" | "net" | "tax" | "gross" | "aiFilled"> {
  return {
    quoteId: str(row.quote_id),
    party: str(row.party_id),
    currency: str(row.currency),
    quoteDate: str(row.quote_date),
    validUntil: str(row.valid_until),
    priceIncludesTax: int(row.price_includes_tax) === 1,
    rounding: str(row.rounding_mode) as TradeQuote["rounding"],
    recordedAt: str(row.recorded_at),
    orderId: optional(row.order_id),
  };
}
function quoteSummaryRow(row: Row): TradeQuoteSummary {
  return {
    ...quoteHeaderRow(row),
    lineCount: int(row.line_count),
    net: int(row.net_minor),
    tax: int(row.tax_minor),
    gross: int(row.gross_minor),
    aiFilled: aiFilled(row),
  };
}

async function insertQuote(db: Query, company: string, quote: TradeQuote) {
  await db.query(
    "INSERT INTO trade_quotes(company_id,quote_id,party_id,currency,quote_date,valid_until,price_includes_tax,rounding_mode,command_hash,recorded_at) VALUES(?,?,?,?,?,?,?,?,?,?)",
    [
      company,
      quote.quoteId,
      quote.party,
      quote.currency,
      quote.quoteDate,
      quote.validUntil,
      quote.priceIncludesTax ? 1 : 0,
      quote.rounding,
      quote.commandHash,
      quote.recordedAt,
    ],
  );
  for (const line of quote.lines)
    await db.query(
      "INSERT INTO trade_quote_lines(company_id,quote_id,line_id,line_no,product_id,tax_code,quantity,unit_price,discount_percent,taxable_charge,net_minor,tax_minor,gross_minor) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)",
      [
        company,
        quote.quoteId,
        line.lineId,
        line.lineNo,
        line.product,
        line.taxCode,
        line.quantity,
        line.unitPrice,
        line.discountPercent,
        line.taxableCharge,
        line.net,
        line.tax,
        line.gross,
      ],
    );
}

/** The quote rows and writes; master-data.ts adds the AI-20 summary from its own module. */
export function tradeQuoteRepository(
  db: Query,
): Omit<TradeQuoteRepository, "tradeQuoteListSummary"> {
  return {
    async tradeQuote(company, quoteId) {
      const rows = await db.query(
        `SELECT q.*,c.order_id FROM ${quoteWithOrder} WHERE q.company_id=? AND q.quote_id=?`,
        [company, quoteId],
      );
      const row = rows[0];
      if (!row) return null;
      const lines = await db.query(
        "SELECT * FROM trade_quote_lines WHERE company_id=? AND quote_id=? ORDER BY line_no",
        [company, quoteId],
      );
      return {
        ...quoteHeaderRow(row),
        commandHash: str(row.command_hash),
        lines: lines.map(orderLineRow),
      };
    },
    async tradeQuoteConversion(company, quoteId) {
      const rows = await db.query(
        "SELECT * FROM trade_quote_conversions WHERE company_id=? AND quote_id=?",
        [company, quoteId],
      );
      const row = rows[0];
      if (!row) return null;
      return {
        quoteId: str(row.quote_id),
        orderId: str(row.order_id),
        commandHash: str(row.command_hash),
        recordedAt: str(row.recorded_at),
      };
    },
    insertTradeQuote: (company, quote) => insertQuote(db, company, quote),
    async insertTradeQuoteConversion(company, conversion) {
      await db.query(
        "INSERT INTO trade_quote_conversions(company_id,quote_id,order_id,command_hash,recorded_at) VALUES(?,?,?,?,?)",
        [
          company,
          conversion.quoteId,
          conversion.orderId,
          conversion.commandHash,
          conversion.recordedAt,
        ],
      );
    },
    async tradeQuotePage(company, query) {
      const fetched = await db.query(quotePageSql, [company, query.cursor ?? "", query.limit + 1]);
      const items = fetched.slice(0, query.limit).map(quoteSummaryRow);
      return {
        items,
        nextCursor: fetched.length > query.limit ? items[items.length - 1].quoteId : null,
      };
    },
  };
}
