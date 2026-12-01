// QUO-01 (D657): migration 022 adds only the three quote tables and their immutability triggers.
// A ledger with posted trade documents upgrades along both paths — the full chain from 020 and the
// adjacent step from 021 with stock on hand — keeping its version rows and every existing row, and
// afterwards takes a quote whose line references an existing product.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { JournalService, TradeDocumentService, TradeQuoteService } from "@erp/core/application";
import { createSqliteStorage } from "../src/storage/index.ts";
import { insertInventoryLayer } from "../src/storage/inventory-writes.ts";
import { journalTools } from "../src/storage/journals.ts";
import { createMasterDataStore } from "../src/storage/master-data.ts";
import {
  countsNames,
  fxAmountsNames,
  fxNames,
  fxRevaluationNames,
  latestMigrationVersion,
  quoteMigrationVersion,
  taxNames,
} from "../src/storage/migrations.ts";
import { sqliteBackend } from "../src/storage/sqlite.ts";
import {
  columnsOf,
  postedTradeLedger,
  pragmaChecks,
  schemaObjects,
  schemaVersion,
  withFxUnrealizedStorage,
} from "./support/inventory-fixture.ts";
import { copyLedgerRows, ledgerAtVersion } from "./support/trade-invoice-list-fixture.ts";
import { orderLine } from "./support/trade-ledger.ts";
import Database from "better-sqlite3";

const predecessorVersion = quoteMigrationVersion - 1;
const paths = [
  { path: "full chain", from: 20 },
  { path: "adjacent", from: predecessorVersion },
];
const quoteTables = ["trade_quote_conversions", "trade_quote_lines", "trade_quotes"];
const quoteObjects = [
  ...quoteTables.map((table) => `table:${table}`),
  ...quoteTables.flatMap((table) => [`trigger:${table}_no_delete`, `trigger:${table}_no_update`]),
].sort();
// INV-09's migration 023 follows 022 and rebuilds inventory_movements with these new objects;
// TAX-02's migration 024 then adds taxNames and FX-02's migration 025 fxNames
// and FX-04's migration 026 fxAmountsNames and INV-14's migration 027 countsNames
// and FX-07's migration 028 fxRevaluationNames.
const returnsObjects = [
  "index:inventory_movements_credit",
  "index:inventory_movements_source",
  "trigger:inventory_movements_return_source",
];
const company = "DEFAULT";

let directory: string, source: string;
beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), "erp-quo01-migration-"));
  source = join(directory, "posted.sqlite");
  await postedTradeLedger(source);
  // A full posted ledger exceeds the default hook timeout under a loaded full suite.
}, 60_000);
afterAll(async () => {
  if (directory) await rm(directory, { recursive: true, force: true });
});

/** A new ledger at `version` holding every row of the posted ledger. */
async function olderCopy(version: number): Promise<string> {
  const filename = join(directory, `${version}.sqlite`);
  await ledgerAtVersion(filename, version);
  copyLedgerRows(source, filename);
  return filename;
}

/** Adds a stock product with one receipt and its open layer (021's inventory tables). */
async function addStockOnHand(filename: string): Promise<void> {
  const backend = sqliteBackend({ filename });
  // `migrating` access: the ledger is deliberately behind the code.
  const db = await backend.acquire(false, true);
  try {
    await db.query(
      "INSERT INTO trade_products SELECT company_id,'WIDGET','Fictional widget',1,1,valid_from,valid_to,'stock',NULL,revenue_account,allowed_tax_codes,default_dimensions,'1000',(SELECT expense_account FROM trade_products WHERE company_id=? AND code='RENT') FROM trade_products WHERE company_id=? AND code='CONSULT'",
      [company, company],
    );
    const [line] = await db.query(
      "SELECT document_id,line_id FROM trade_document_lines WHERE company_id=? ORDER BY document_id,line_id LIMIT 1",
      [company],
    );
    const [journal] = await db.query(
      "SELECT id FROM journal_entries WHERE company_id=? ORDER BY id LIMIT 1",
      [company],
    );
    const receipt = { quantityMicros: 2_000_000, costMinor: 600 };
    // A raw insert: 021's movements have no INV-09 columns for insertInventoryMovement to write.
    const [movement] = await db.query(
      "INSERT INTO inventory_movements(company_id,kind,product_id,accounting_date,document_id,line_id,quantity_micros,cost_minor,journal_id,reverses_sequence) VALUES(?,'receipt','WIDGET','2026-04-20',?,?,?,?,?,NULL) RETURNING sequence",
      [
        company,
        line.document_id,
        line.line_id,
        receipt.quantityMicros,
        receipt.costMinor,
        journal.id,
      ],
    );
    const sequence = Number(movement.sequence);
    await insertInventoryLayer(db, {
      company,
      sequence,
      product: "WIDGET",
      inventoryAccount: "1000",
      originalQuantityMicros: receipt.quantityMicros,
      originalCostMinor: receipt.costMinor,
    });
  } finally {
    await db.release();
    await backend.close();
  }
}

function readOnly<T>(filename: string, read: (db: Database.Database) => T): T {
  const db = new Database(filename, { readonly: true });
  try {
    return read(db);
  } finally {
    db.close();
  }
}
const tablesOf = (filename: string) =>
  readOnly(
    filename,
    (db) =>
      db
        .prepare(
          "SELECT name FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\' AND name<>'schema_migrations' ORDER BY name",
        )
        .pluck()
        .all() as string[],
  );
const versionsOf = (filename: string) =>
  readOnly(filename, (db) => db.prepare("SELECT * FROM schema_migrations ORDER BY version").all());
/** Sorted rows of each of `columns`' tables, reading only the listed columns. */
const rowsOf = (filename: string, columns: Record<string, string[]>) =>
  readOnly(filename, (db) =>
    Object.fromEntries(
      Object.entries(columns).map(([table, names]) => [
        table,
        db
          .prepare(`SELECT ${names.map((name) => `"${name}"`).join(",")} FROM "${table}"`)
          .all()
          .map((row) => JSON.stringify(row))
          .sort(),
      ]),
    ),
  );

async function migrated(filename: string): Promise<void> {
  const storage = createSqliteStorage({ filename });
  try {
    await storage.migrate();
    await storage.verifySchema();
  } finally {
    await storage.close();
  }
}

/** Creates a quote on CONSULT and converts it, so quote and order lines reference the product. */
async function quoteAndConvert(filename: string) {
  const store = createMasterDataStore({ filename });
  try {
    const clock = { ...journalTools, now: () => "2026-04-25T12:00:00.000Z" };
    const orders = new TradeDocumentService(store, new JournalService(store, clock), clock);
    const quotes = new TradeQuoteService(store, orders, clock);
    await quotes.createQuote({
      company,
      quoteId: "Q-MIGRATED",
      party: "C1",
      currency: "CNY",
      quoteDate: "2026-04-25",
      validUntil: "2026-04-30",
      priceIncludesTax: false,
      rounding: "line",
      lines: [{ ...orderLine("L1", "2", "50.00"), product: "CONSULT" }],
    });
    await quotes.convertQuote({
      company,
      quoteId: "Q-MIGRATED",
      orderId: "SO-MIGRATED",
      orderDate: "2026-04-25",
    });
    return await quotes.quote(company, "Q-MIGRATED");
  } finally {
    await store.close();
  }
}

describe.each(paths)("022 upgrades a posted ledger along the $path from $from", ({ from }) => {
  it("adds only the quote objects, keeps every row and then takes a product-referencing quote", async () => {
    const filename = await olderCopy(from);
    if (from === predecessorVersion) await addStockOnHand(filename);
    const columns = Object.fromEntries(
      tablesOf(filename).map((table) => [table, columnsOf(filename, table)]),
    );
    const before = {
      objects: schemaObjects(filename),
      rows: rowsOf(filename, columns),
      versions: versionsOf(filename),
    };
    expect(before.versions).toHaveLength(from);
    if (from === predecessorVersion) {
      expect(before.rows.inventory_movements).toHaveLength(1);
      expect(before.rows.inventory_layers).toHaveLength(1);
    }

    await migrated(filename);

    const added = schemaObjects(filename).filter((name) => !before.objects.includes(name));
    expect(added).toEqual(
      from === predecessorVersion
        ? withFxUnrealizedStorage([
            ...quoteObjects,
            ...returnsObjects,
            ...taxNames,
            ...fxNames,
            ...fxAmountsNames,
            ...countsNames,
            ...fxRevaluationNames,
          ])
        : expect.arrayContaining(quoteObjects),
    );
    expect(schemaObjects(filename)).toEqual(schemaObjects(source));
    expect(versionsOf(filename).slice(0, from)).toEqual(before.versions);
    expect(schemaVersion(filename)).toBe(latestMigrationVersion);
    expect(rowsOf(filename, columns)).toEqual(before.rows);
    const quoteColumns = Object.fromEntries(quoteTables.map((t) => [t, columnsOf(filename, t)]));
    expect(rowsOf(filename, quoteColumns)).toEqual(
      Object.fromEntries(quoteTables.map((t) => [t, []])),
    );
    expect(pragmaChecks(filename)).toEqual({ foreignKeyCheck: [], integrityCheck: "ok" });

    const quoted = await quoteAndConvert(filename);
    expect(quoted).toMatchObject({ status: "converted", orderId: "SO-MIGRATED" });
    expect(quoted.lines).toMatchObject([{ product: "CONSULT" }]);
    expect(pragmaChecks(filename)).toEqual({ foreignKeyCheck: [], integrityCheck: "ok" });
  });
});
