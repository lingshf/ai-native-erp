// AI-10 (D870) bench seeds: half the seeded documents carry the "AI drafted" label, so the list
// reads time the per-row origin lookup. Every second document by id, written like the seeds.
import type Database from "better-sqlite3";

const sources = {
  tradeInvoice: { table: "trade_documents", id: "document_id" },
  tradeOrder: { table: "trade_orders", id: "order_id" },
  tradeQuote: { table: "trade_quotes", id: "quote_id" },
} as const;

/** Labels every second document of `kind` by id; returns how many it labelled. */
export function labelHalf(db: Database.Database, kind: keyof typeof sources): number {
  const { table, id } = sources[kind];
  return db
    .prepare(
      `INSERT INTO ai_document_origins
       SELECT company_id, ?, ${id}, '2026-01-15T08:00:00.000Z' FROM (
         SELECT company_id, ${id}, row_number() OVER (ORDER BY company_id, ${id}) AS n FROM ${table}
       ) WHERE n % 2 = 0`,
    )
    .run(kind).changes;
}
