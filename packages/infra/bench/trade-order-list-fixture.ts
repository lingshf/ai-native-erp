// TORD-03 / TORD-05 / TORD-06 fixture, shared by the TORD list bench (trade-order-list.ts) and the
// AI-19 interpret bench (ai-interpret-trade-order-list.ts, D1026); its rules are unchanged.
// The seed writes only the two order tables directly, with foreign keys off on the seeding
// connection (no parties, products or tax codes are needed by the list read path).
// TORD-05 fixture (deterministic, by order index n = 1..10,000, orderId PO-00000n):
//   party: P01 when n % 100 === 0 (exactly 100 orders, evenly spread), otherwise P02..P50 as
//          P{2 + n % 49}; 50 parties in total;
//   side:  AP for odd n, AR for even n (alternating by orderId);
//   date:  2026-12-15 for n > 9,950 (PO-009951..PO-010000, the 50 largest orderIds), otherwise
//          2026-01-01 + ((n - 1) % 334) days, i.e. within 2026-01-01..2026-11-30.
// TINV-03 invoice fixture (only trade_document_lines and open_items, which the invoicing
// aggregate reads), one invoice per invoiced order:
//   n % 3 === 1: every line invoiced in full (full);
//   n % 3 === 0: half of line L1 invoiced (partial);
//   n % 3 === 2: nothing invoiced (none); PO-000002 also has one cancelled invoice on all lines.
// AI marks: labelHalf marks every even-numbered orderId, i.e. every AR order and no AP order.
import assert from "node:assert/strict";
import Database from "better-sqlite3";
import { MasterDataService } from "@erp/core/application";
import { quantityMicros } from "@erp/core/domain";
import { createSqliteStorage } from "../src/storage/index.ts";
import { createMasterDataStore } from "../src/storage/master-data.ts";
import { labelHalf } from "./ai-origin-seed.ts";

export const orders = 10_000;
export const orderId = (index: number) => `PO-${String(index).padStart(6, "0")}`;

// Deterministic 1–20 lines per order.
export const lineCount = (index: number) => 1 + ((index * 7919) % 20);
export const partyOf = (index: number) =>
  index % 100 === 0 ? "P01" : `P${String(2 + (index % 49)).padStart(2, "0")}`;
export const sideOf = (index: number) => (index % 2 ? "AP" : "AR");
export const dateOf = (index: number) =>
  index > 9_950
    ? "2026-12-15"
    : new Date(Date.UTC(2026, 0, 1 + ((index - 1) % 334))).toISOString().slice(0, 10);
const cancelled = 2;
export const invoicingOf = (index: number) =>
  index % 3 === 1 ? "full" : index % 3 === 0 ? "partial" : "none";
const documentId = (index: number) => `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`;

export async function seed(filename: string) {
  const storage = createSqliteStorage({ filename });
  try {
    await storage.migrate();
  } finally {
    await storage.close();
  }
  const store = createMasterDataStore({ filename });
  try {
    await new MasterDataService(store).initialize(2026);
  } finally {
    await store.close();
  }
  const db = new Database(filename);
  let lines = 0;
  let invoiceLines = 0;
  try {
    db.pragma("foreign_keys = OFF");
    const order = db.prepare(
      `INSERT INTO trade_orders VALUES('DEFAULT',?,?,?,'CNY',?,0,'line',?,'2026-01-15T08:00:00.000Z')`,
    );
    const line = db.prepare(
      `INSERT INTO trade_order_lines VALUES('DEFAULT',?,?,?,'EXPENSE','VAT','1','100','0','0',10000,1300,11300)`,
    );
    const invoiceLine = db.prepare(
      `INSERT INTO trade_document_lines VALUES('DEFAULT',?,?,?,'P','EXPENSE','VAT','VAT','13',?,?,'100','0','0',10000,1300,11300,1300,?,?,10000,'matched')`,
    );
    const openItem = db.prepare(
      `INSERT INTO open_items VALUES('DEFAULT',?,?,'P02','2202','{}','CNY','2026-01-15','2026-01-15','2026-02-15','2026-02-15',11300,10000,1300,?,?,?,?,1)`,
    );
    const invoice = (index: number, lineIds: number, quantity: string, status: string) => {
      const document = documentId(index);
      const open = status === "open";
      openItem.run(
        document,
        sideOf(index),
        open ? 11300 : 0,
        open ? 10000 : 0,
        open ? 1300 : 0,
        status,
      );
      for (let n = 1; n <= lineIds; n++) {
        invoiceLine.run(
          document,
          `I${n}`,
          n,
          quantity,
          Number(quantityMicros(quantity)),
          orderId(index),
          `L${n}`,
        );
        invoiceLines++;
      }
    };
    db.transaction(() => {
      for (let index = 1; index <= orders; index++) {
        const id = orderId(index);
        order.run(id, sideOf(index), partyOf(index), dateOf(index), "a".repeat(64));
        for (let n = 1; n <= lineCount(index); n++) {
          line.run(id, `L${n}`, n);
          lines++;
        }
        const status = invoicingOf(index);
        if (status === "full") invoice(index, lineCount(index), "1", "open");
        else if (status === "partial") invoice(index, 1, "0.5", "open");
        else if (index === cancelled) invoice(index, lineCount(index), "1", "cancelled");
      }
    })();
    // TORD-06 (head only): the seed bypasses posting, so the stored status is written here from
    // the same fixture rule; every listed item's column is still checked against invoicingOf.
    const stored = db
      .prepare("SELECT count(*) FROM sqlite_schema WHERE name='trade_order_invoicing'")
      .pluck()
      .get();
    if (stored) {
      const status = db.prepare(
        "UPDATE trade_order_invoicing SET status=? WHERE company_id='DEFAULT' AND order_id=?",
      );
      db.transaction(() => {
        for (let index = 1; index <= orders; index++)
          status.run(invoicingOf(index), orderId(index));
      })();
    }
    assert.equal(labelHalf(db, "tradeOrder"), Math.floor(orders / 2));
  } finally {
    db.close();
  }
  return { lines, invoiceLines };
}
