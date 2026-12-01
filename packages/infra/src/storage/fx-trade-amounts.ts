// FX-05 (fx design §5.2, §6.4): the side-table rows of foreign invoices and credit notes, written
// through the FX-04 writers in foreign-key order, and the stored invoice amounts a credit inherits.
import type {
  FxTradeAmountsRepository,
  FxTradeRows,
  StoredFxDocument,
} from "@erp/core/application";
import {
  insertFxDocumentAmounts,
  insertFxDocumentLineAmounts,
  insertFxItemAmounts,
  insertJournalLineCurrency,
  type FxRateSnapshot,
} from "./fx-amounts.ts";
import type { Connection, Row } from "./types.ts";

type Db = Pick<Connection, "query">;

async function insertFxTradeAmounts(db: Db, company: string, rows: FxTradeRows): Promise<void> {
  const { snapshot, document, item } = rows;
  if (document) {
    const { lines, documentId, ...totals } = document;
    await insertFxDocumentAmounts(db, company, [{ documentId, ...snapshot, ...totals }]);
    await insertFxDocumentLineAmounts(
      db,
      company,
      lines.map((line) => ({
        documentId,
        lineId: line.lineId,
        netAccMinor: line.net,
        deductibleTaxAccMinor: line.deductibleTax,
        expenseTaxAccMinor: line.expenseTax,
        grossAccMinor: line.gross,
      })),
    );
  }
  await insertFxItemAmounts(db, company, [{ ...item, ...snapshot }]);
  const { currency, rateE8, factor } = snapshot;
  await insertJournalLineCurrency(
    db,
    company,
    rows.journalLines.map((line) => ({ ...line, currency, rateE8, factor })),
  );
}

const amount = (value: unknown) => Number(value);

function snapshotOf(row: Row): FxRateSnapshot {
  return {
    rateType: row.rate_type as FxRateSnapshot["rateType"],
    currency: String(row.currency),
    validFrom: String(row.valid_from),
    version: amount(row.version),
    rateE8: amount(row.rate_e8),
    factor: amount(row.factor),
  };
}

/** One document row and its lines in document line order; null for an accounting document. */
async function fxDocumentAmounts(
  db: Db,
  company: string,
  documentId: string,
): Promise<StoredFxDocument | null> {
  const [row] = await db.query(
    "SELECT * FROM fx_document_amounts WHERE company_id=? AND document_id=?",
    [company, documentId],
  );
  if (row === undefined) return null;
  const lines = await db.query(
    `SELECT f.* FROM fx_document_line_amounts f JOIN trade_document_lines l
      ON l.company_id=f.company_id AND l.document_id=f.document_id AND l.line_id=f.line_id
    WHERE f.company_id=? AND f.document_id=? ORDER BY l.line_no`,
    [company, documentId],
  );
  return {
    snapshot: snapshotOf(row),
    netAccMinor: amount(row.net_acc_minor),
    taxAccMinor: amount(row.tax_acc_minor),
    grossAccMinor: amount(row.gross_acc_minor),
    lines: lines.map((line) => ({
      lineId: String(line.line_id),
      net: amount(line.net_acc_minor),
      deductibleTax: amount(line.deductible_tax_acc_minor),
      expenseTax: amount(line.expense_tax_acc_minor),
      gross: amount(line.gross_acc_minor),
    })),
  };
}

export function fxTradeAmountsRepository(db: Db): FxTradeAmountsRepository {
  return {
    insertFxTradeAmounts: (company, rows) => insertFxTradeAmounts(db, company, rows),
    fxDocumentAmounts: (company, documentId) => fxDocumentAmounts(db, company, documentId),
  };
}
