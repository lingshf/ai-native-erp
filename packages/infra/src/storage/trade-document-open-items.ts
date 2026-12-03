import type { TradeDocumentRepository } from "@erp/core/application";
import { openItemRow, str } from "./trade-document-rows.ts";
import { segments } from "./trade-document-segments.ts";
import type { Connection } from "./types.ts";

const openItemSelect =
  "SELECT o.*,d.kind,d.external_no,t.discount_percent,t.allow_partial_discount FROM open_items o JOIN trade_item_sources d ON d.company_id=o.company_id AND d.item_id=o.item_id JOIN trade_invoice_terms t ON t.company_id=o.company_id AND t.item_id=o.item_id";
export function openItemQueries(
  db: Pick<Connection, "query">,
): Pick<TradeDocumentRepository, "openItem" | "openItemPage"> {
  return {
    async openItem(company, itemId) {
      const rows = await db.query(`${openItemSelect} WHERE o.company_id=? AND o.item_id=?`, [
        company,
        itemId,
      ]);
      return rows[0]
        ? openItemRow(rows[0], (await segments(db, company, [itemId])).get(itemId) ?? [])
        : null;
    },
    async openItemPage(company, query) {
      const [due, item] = query.cursor === undefined ? ["", ""] : query.cursor.split("|");
      const filters = [
        ...(query.party === undefined ? [] : ["o.party_id=?"]),
        ...(query.status === undefined ? [] : ["o.status=?"]),
        ...(query.currency === undefined ? [] : ["o.currency=?"]),
        ...(query.side === undefined ? [] : ["o.side=?"]),
      ];
      const rows = await db.query(
        `${openItemSelect} WHERE o.company_id=?${filters.map((filter) => ` AND ${filter}`).join("")} AND (o.due_date>? OR (o.due_date=? AND o.item_id>?)) ORDER BY o.due_date,o.item_id LIMIT ?`,
        [
          company,
          ...(query.party === undefined ? [] : [query.party]),
          ...(query.status === undefined ? [] : [query.status]),
          ...(query.currency === undefined ? [] : [query.currency]),
          ...(query.side === undefined ? [] : [query.side]),
          due,
          due,
          item,
          query.limit + 1,
        ],
      );
      const page = rows.slice(0, query.limit);
      const values = await segments(
        db,
        company,
        page.map((row) => str(row.item_id)),
      );
      const invoices = page.filter((row) => row.kind === "invoice").map((row) => str(row.item_id));
      const stock = await stockLines(db, company, invoices);
      const items = page.map((row) => ({
        ...openItemRow(row, values.get(str(row.item_id)) ?? []),
        stockLines: stock.get(str(row.item_id)) ?? [],
      }));
      return {
        items,
        nextCursor:
          rows.length > query.limit
            ? `${items[items.length - 1].dueDate}|${items[items.length - 1].itemId}`
            : null,
      };
    },
  };
}

/**
 * §15.11 D707: per invoice, the lines with an original receipt or issue, in posting order. One
 * read per page on the inventory_movements_document index; returns never add lines.
 */
async function stockLines(
  db: Pick<Connection, "query">,
  company: string,
  invoiceIds: readonly string[],
): Promise<Map<string, string[]>> {
  const lines = new Map<string, string[]>();
  if (!invoiceIds.length) return lines;
  const rows = await db.query(
    `SELECT document_id,line_id FROM inventory_movements WHERE company_id=? AND document_id IN(${invoiceIds.map(() => "?").join(",")}) AND credit_id IS NULL AND kind IN ('receipt','issue') ORDER BY sequence`,
    [company, ...invoiceIds],
  );
  for (const row of rows) {
    const found = lines.get(str(row.document_id)) ?? [];
    if (!found.includes(str(row.line_id))) found.push(str(row.line_id));
    lines.set(str(row.document_id), found);
  }
  return lines;
}
