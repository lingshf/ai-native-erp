// TAX-02 acceptance 1 (TAX-AC-16): migration 024 upgrades a posted ledger along both paths of
// tax design §9 without touching a posted row, and the unsettled-details query uses its index.
import { createHash } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createSqliteStorage } from "../src/storage/index.ts";
import {
  countsNames,
  fxAmountsNames,
  fxNames,
  fxRevaluationNames,
  latestMigrationVersion,
  taxMigrationVersion,
  taxNames,
} from "../src/storage/migrations.ts";
import {
  pragmaChecks,
  postedTradeLedger,
  schemaObjects,
  schemaVersion,
  withFxUnrealizedStorage,
} from "./support/inventory-fixture.ts";
import { taxDateIndexStep, unsettledDetailsPlan } from "./support/tax-ledger.ts";
import { copyLedgerRows, ledgerAtVersion } from "./support/trade-invoice-list-fixture.ts";

const paths = [
  { path: "full chain", from: 20 },
  { path: "adjacent", from: taxMigrationVersion - 1 },
];
const postedTables = ["journal_entries", "journal_lines", "receipts"];
const taxTables = [
  "tax_detail_claims",
  "tax_position_events",
  "tax_settlement_settings",
  "tax_statement_details",
  "tax_statement_lines",
];

let directory: string, source: string;
beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), "erp-tax02-migration-"));
  source = join(directory, "posted.sqlite");
  await postedTradeLedger(source);
});
afterAll(async () => {
  if (directory) await rm(directory, { recursive: true, force: true });
});

function readOnly<T>(filename: string, read: (db: Database.Database) => T): T {
  const db = new Database(filename, { readonly: true });
  try {
    return read(db);
  } finally {
    db.close();
  }
}

/** The sorted SHA-256 of every row of each table. */
const rowHashes = (filename: string, tables: readonly string[]) =>
  readOnly(filename, (db) =>
    Object.fromEntries(
      tables.map((table) => [
        table,
        db
          .prepare(`SELECT * FROM "${table}"`)
          .all()
          .map((row) => createHash("sha256").update(JSON.stringify(row)).digest("hex"))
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

describe.each(paths)("024 upgrades a posted ledger along the $path from $from", ({ from }) => {
  it("adds only the tax objects, keeps every posted row and plans details by tax date", async () => {
    const filename = join(directory, `${from}.sqlite`);
    await ledgerAtVersion(filename, from);
    copyLedgerRows(source, filename);
    const before = { objects: schemaObjects(filename), rows: rowHashes(filename, postedTables) };
    expect(before.rows.journal_entries.length).toBeGreaterThan(0);

    await migrated(filename);

    const added = schemaObjects(filename).filter((name) => !before.objects.includes(name));
    expect(added).toEqual(
      from === taxMigrationVersion - 1
        ? withFxUnrealizedStorage([
            ...taxNames,
            ...fxNames,
            ...fxAmountsNames,
            ...countsNames,
            ...fxRevaluationNames,
          ])
        : expect.arrayContaining(taxNames),
    );
    expect(schemaObjects(filename)).toEqual(schemaObjects(source));
    expect(schemaVersion(filename)).toBe(latestMigrationVersion);
    expect(rowHashes(filename, postedTables)).toEqual(before.rows);
    expect(rowHashes(filename, taxTables)).toEqual(
      Object.fromEntries(taxTables.map((table) => [table, []])),
    );
    expect(unsettledDetailsPlan(filename)).toContainEqual(expect.stringMatching(taxDateIndexStep));
    expect(pragmaChecks(filename)).toEqual({ foreignKeyCheck: [], integrityCheck: "ok" });
  });
});
