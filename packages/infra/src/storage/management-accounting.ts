import type { CvpSalesTotals, ManagementAccountingRepository } from "@erp/core/application";
import { quantityMicros } from "@erp/core/domain";
import type { Connection } from "./types.ts";

// FAMA-03 (D857): one product's net AR sales and cost of sales in a month. Invoices count on their
// accounting date and leave on the date they are cancelled; credit notes count against them on
// their journal date and come back when cancelled. Only reads; no migration (the indexes on
// inventory movements by product and date and on credit lines by source already exist).
const invoiceTotals = `WITH moves AS (
  SELECT d.document_id,d.currency,1 AS sign FROM trade_documents d
  WHERE d.company_id=? AND d.side='AR' AND d.accounting_date BETWEEN ? AND ?
  UNION ALL
  SELECT d.document_id,d.currency,-1 FROM trade_actions a
  JOIN trade_documents d ON d.company_id=a.company_id AND d.document_id=a.related_id
  WHERE a.company_id=? AND a.kind='cancel' AND d.side='AR' AND a.accounting_date BETWEEN ? AND ?)
SELECT coalesce(sum(m.sign*l.quantity_micros),0) AS quantity,
  coalesce(sum(m.sign*l.net_minor),0) AS net, coalesce(max(m.currency<>?),0) AS foreign_sale
FROM moves m JOIN trade_document_lines l
  ON l.company_id=? AND l.document_id=m.document_id AND l.product_id=?`;
const creditLines = `WITH moves AS (
  SELECT s.item_id AS credit_id,-1 AS sign FROM trade_item_sources s
  JOIN journal_entries j ON j.company_id=s.company_id AND j.id=s.journal_id
  WHERE s.company_id=? AND s.kind='credit' AND j.accounting_date BETWEEN ? AND ?
  UNION ALL
  SELECT a.related_id,1 FROM trade_actions a
  JOIN trade_item_sources s ON s.company_id=a.company_id AND s.item_id=a.related_id AND s.kind='credit'
  WHERE a.company_id=? AND a.kind='cancel' AND a.accounting_date BETWEEN ? AND ?)
SELECT m.sign,c.quantity,c.net_minor,d.currency FROM moves m
JOIN trade_credit_lines c ON c.company_id=? AND c.credit_id=m.credit_id
JOIN trade_document_lines l
  ON l.company_id=c.company_id AND l.document_id=c.invoice_id AND l.line_id=c.source_line_id
JOIN trade_documents d ON d.company_id=l.company_id AND d.document_id=l.document_id
WHERE l.product_id=? AND d.side='AR'`;
const costOfSales = `SELECT coalesce(sum(CASE WHEN kind IN ('issue','sales_return_reversal')
  THEN cost_minor ELSE -cost_minor END),0) AS cost
FROM inventory_movements WHERE company_id=? AND product_id=? AND accounting_date BETWEEN ? AND ?
  AND kind IN ('issue','issue_reversal','sales_return','sales_return_reversal')`;

const big = (value: unknown) => BigInt(value as number | bigint);

export function managementAccountingRepository(
  db: Pick<Connection, "query">,
): ManagementAccountingRepository {
  return {
    async cvpSales(company, month, product, currency): Promise<CvpSalesTotals> {
      const days = [company, `${month}-01`, `${month}-31`] as const;
      const [invoices] = await db.query(invoiceTotals, [
        ...days,
        ...days,
        currency,
        company,
        product,
      ]);
      const credits = await db.query(creditLines, [...days, ...days, company, product]);
      const [cost] = await db.query(costOfSales, [company, product, `${month}-01`, `${month}-31`]);
      let volumeMicros = big(invoices?.quantity ?? 0);
      let revenueMinor = big(invoices?.net ?? 0);
      for (const line of credits) {
        volumeMicros += big(line.sign) * quantityMicros(String(line.quantity));
        revenueMinor += big(line.sign) * big(line.net_minor);
      }
      return {
        volumeMicros,
        revenueMinor,
        costMinor: big(cost?.cost ?? 0),
        foreign:
          big(invoices?.foreign_sale ?? 0) === 1n ||
          credits.some((line) => line.currency !== currency),
      };
    },
  };
}
