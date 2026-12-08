// AI-20 (D1032) fixture for the `tradeQuoteList` interpret bench (ai-interpret-trade-quote-list.ts).
// The seed writes only the three quote tables directly, with foreign keys off on the seeding
// connection (the list read path needs no customers, products or tax codes, nor order lines).
// Rules, by quote index n = 1..10,000 (quoteId QT-00000n, fixed width, so in the same order as n):
//   customer P{1 + n % 50} (two digits); currency CNY; prices exclude tax; line rounding;
//   lines:  1 + (n × 7919) % 20, each net 100.00, tax 13.00, gross 113.00;
//   status: n % 3 = 0 converted (order SO-00000n), quote date 2026-01-01 + ((n − 1) % 334) days,
//           valid until 2099-12-31; n % 3 = 1 open, same dates; n % 3 = 2 expired, quote date
//           2025-12-01, valid until 2025-12-31.
// So on any business day in 2026-01-01..2099-12-31 no quote's status depends on the day.
// AI marks: labelHalf marks every even n.
import assert from "node:assert/strict";
import Database from "better-sqlite3";
import { MasterDataService } from "@erp/core/application";
import { createSqliteStorage } from "../src/storage/index.ts";
import { createMasterDataStore } from "../src/storage/master-data.ts";
import { labelHalf } from "./ai-origin-seed.ts";

export const quotes = 10_000;
/** The business days on which every fixture quote keeps its status. */
export const stableDays = { from: "2026-01-01", to: "2099-12-31" } as const;

const padded = (index: number) => String(index).padStart(6, "0");
export const quoteId = (index: number) => `QT-${padded(index)}`;
export const lineCount = (index: number) => 1 + ((index * 7919) % 20);
export const statusOf = (index: number) =>
  index % 3 === 0 ? "converted" : index % 3 === 1 ? "open" : "expired";
const partyOf = (index: number) => `P${String(1 + (index % 50)).padStart(2, "0")}`;
const recentDate = (index: number) =>
  new Date(Date.UTC(2026, 0, 1 + ((index - 1) % 334))).toISOString().slice(0, 10);
const datesOf = (index: number) =>
  statusOf(index) === "expired"
    ? { quoteDate: "2025-12-01", validUntil: "2025-12-31" }
    : { quoteDate: recentDate(index), validUntil: "2099-12-31" };

async function migrated(filename: string) {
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
}

/** Seeds `filename` by the rules above; returns how many lines it wrote. */
export async function seed(filename: string) {
  await migrated(filename);
  const db = new Database(filename);
  let lines = 0;
  try {
    db.pragma("foreign_keys = OFF");
    const at = "'2026-01-15T08:00:00.000Z'";
    const quote = db.prepare(
      `INSERT INTO trade_quotes VALUES('DEFAULT',?,?,'CNY',?,?,0,'line',?,${at})`,
    );
    const line = db.prepare(
      `INSERT INTO trade_quote_lines VALUES('DEFAULT',?,?,?,'GOODS','VAT','1','100','0','0',10000,1300,11300)`,
    );
    const conversion = db.prepare(
      `INSERT INTO trade_quote_conversions VALUES('DEFAULT',?,?,?,${at})`,
    );
    db.transaction(() => {
      for (let index = 1; index <= quotes; index++) {
        const id = quoteId(index);
        const { quoteDate, validUntil } = datesOf(index);
        quote.run(id, partyOf(index), quoteDate, validUntil, "a".repeat(64));
        for (let n = 1; n <= lineCount(index); n++) {
          line.run(id, `L${n}`, n);
          lines++;
        }
        if (statusOf(index) === "converted")
          conversion.run(id, `SO-${padded(index)}`, "b".repeat(64));
      }
    })();
    assert.equal(labelHalf(db, "tradeQuote"), quotes / 2);
  } finally {
    db.close();
  }
  return { lines };
}
