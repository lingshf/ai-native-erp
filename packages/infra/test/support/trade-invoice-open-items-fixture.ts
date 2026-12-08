// AI-18 (D1021): one open item per invoice written by seedInvoiceList (trade-invoice-list-fixture),
// for the tradeInvoiceList interpret bench. Rows go in directly with foreign keys ON (each item's
// trade_item_sources parent comes from the trade_documents insert trigger) and are checked with
// PRAGMA foreign_key_check; the schema's
// CHECKs hold every status to its remaining balance. Net equals gross and tax is 0, as on the
// invoice rows.
import assert from "node:assert/strict";
import Database from "better-sqlite3";
import { fixtureDocumentId, rowGross } from "./trade-invoice-list-fixture.ts";

export interface InvoiceOpenItemRow {
  readonly sequence: number;
  readonly side: "AP" | "AR";
  readonly party: string;
  readonly accountingDate: string;
  readonly dueDate: string;
  readonly status: "open" | "settled" | "cancelled";
  readonly remaining: number;
  readonly currency?: string;
  readonly gross?: number;
}

/** The control account seedInvoiceList creates for its AP profile. */
const controlAccount = "2100";

/** Writes one open item per row in company DEFAULT; returns the open-item count. */
export function seedInvoiceOpenItems(filename: string, rows: Iterable<InvoiceOpenItemRow>): number {
  const db = new Database(filename);
  try {
    db.pragma("foreign_keys = ON");
    const item = db.prepare(
      `INSERT INTO open_items(company_id,item_id,side,party_id,control_account,dimensions,currency,accounting_date,document_date,due_date,discount_date,gross_minor,net_minor,tax_minor,remaining_gross_minor,remaining_net_minor,remaining_tax_minor,status,revision)
       VALUES('DEFAULT',?,?,?,?,'{}',?,?,?,?,?,?,?,0,?,?,0,?,1)`,
    );
    db.transaction(() => {
      for (const row of rows) {
        const id = fixtureDocumentId(row.sequence);
        const gross = rowGross(row);
        item.run(
          id,
          row.side,
          row.party,
          controlAccount,
          row.currency ?? "CNY",
          row.accountingDate,
          row.accountingDate,
          row.dueDate,
          row.dueDate,
          gross,
          gross,
          row.remaining,
          row.remaining,
          row.status,
        );
      }
    })();
    assert.deepEqual(db.pragma("foreign_key_check"), []);
    return db
      .prepare("SELECT count(*) FROM open_items WHERE company_id='DEFAULT'")
      .pluck()
      .get() as number;
  } finally {
    db.close();
  }
}
