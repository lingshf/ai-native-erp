// AI-10 (D870, D657) acceptance 7: migration 034 on ledgers with data, along both paths with their
// own fixtures. The full chain from 022 only proves every document comes through readable and
// unlabelled; the adjacent step from 033 compares rows and read DTOs with the base's baseline,
// `fixtures/ai-10-base.json` (support/ai-origins-ledger.ts run on base 32b97ed before upgrading).
import { readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  aiOriginMigrationVersion,
  latestMigrationVersion,
  quoteMigrationVersion,
} from "../../src/storage/migrations.ts";
import {
  type DocumentReads,
  documentLedger,
  documentReads,
  labelled,
} from "../support/ai-origins-ledger.ts";
import {
  fingerprintOf,
  labelCounts,
  olderLedger,
  upgradeTo,
} from "../support/ai-origins-upgrade.ts";
import { pragmaChecks, schemaVersion } from "../support/inventory-fixture.ts";
import {
  type Columns,
  migrated,
  readOnly,
  rowHashes,
  tableColumns,
} from "../support/migration-rows.ts";

const base = JSON.parse(
  readFileSync(new URL("../fixtures/ai-10-base.json", import.meta.url), "utf8"),
) as { base: string; columns: Columns; hashes: Record<string, string[]>; reads: DocumentReads };
const clean = { foreignKeyCheck: [], integrityCheck: "ok" };
const unlabelled = { labelledDrafts: 0, drafts: 1, origins: 0 };
const documentTables = [
  "journal_entries",
  "journal_drafts",
  "trade_documents",
  "trade_orders",
  "trade_quotes",
];

let directory: string, source: string;
beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), "erp-ai10-migration-"));
  source = join(directory, "source.sqlite");
  await documentLedger(source);
}, 60_000);
afterAll(async () => {
  if (directory) await rm(directory, { recursive: true, force: true });
});

/** Each document table's row count and sorted primary keys. */
const documentKeys = (filename: string) =>
  readOnly(filename, (db) =>
    Object.fromEntries(
      documentTables.map((table) => {
        const key = db
          .prepare("SELECT name FROM pragma_table_info(?) WHERE pk>0 ORDER BY pk")
          .pluck()
          .all(table) as string[];
        const rows = db
          .prepare(`SELECT ${key.map((name) => `"${name}"`).join(",")} FROM "${table}"`)
          .raw()
          .all()
          .map((row) => JSON.stringify(row))
          .sort();
        return [table, { count: rows.length, keys: rows }];
      }),
    ),
  );

/** The fingerprint of a new ledger migrated straight to the latest version. */
async function freshFingerprint() {
  const filename = join(directory, "fresh.sqlite");
  await migrated(filename);
  return fingerprintOf(filename);
}

describe("034 AI document origins", () => {
  it("upgrades along the full chain from 022 one version at a time", async () => {
    const filename = join(directory, "chain.sqlite");
    await olderLedger(source, filename, quoteMigrationVersion);
    const keys = documentKeys(filename);
    for (const { count } of Object.values(keys)) expect(count).toBeGreaterThan(0);

    for (let version = quoteMigrationVersion + 1; version < aiOriginMigrationVersion; version++) {
      await upgradeTo(filename, version);
      expect(schemaVersion(filename)).toBe(version);
      expect(documentKeys(filename)).toEqual(keys);
    }
    await migrated(filename);

    expect(schemaVersion(filename)).toBe(latestMigrationVersion);
    expect(documentKeys(filename)).toEqual(keys);
    expect(pragmaChecks(filename)).toEqual(clean);
    const reads = await documentReads(filename);
    expect(reads).toEqual(labelled(reads, false));
    expect(labelCounts(filename)).toEqual(unlabelled);
    expect(await fingerprintOf(filename)).toBe(await freshFingerprint());
  });

  it("upgrades adjacent from 033 keeping the base's rows and read DTOs", async () => {
    const filename = join(directory, "adjacent.sqlite");
    await olderLedger(source, filename, aiOriginMigrationVersion - 1);
    // The same fixture: before upgrading, the head-built rows already hash to the base's.
    const columns = tableColumns(filename);
    expect(Object.fromEntries(Object.keys(base.columns).map((t) => [t, columns[t]]))).toEqual(
      base.columns,
    );
    expect(rowHashes(filename, base.columns)).toEqual(base.hashes);

    await migrated(filename);

    expect(schemaVersion(filename)).toBe(latestMigrationVersion);
    const upgraded = tableColumns(filename);
    expect(upgraded.journal_drafts).toEqual([...base.columns.journal_drafts, "ai_filled"]);
    expect(rowHashes(filename, base.columns)).toEqual(base.hashes);
    expect(await documentReads(filename)).toEqual(labelled(base.reads, false));
    expect(labelCounts(filename)).toEqual(unlabelled);
    expect(pragmaChecks(filename)).toEqual(clean);
    expect(await fingerprintOf(filename)).toBe(await freshFingerprint());
  });

  it("rejects updating or deleting an origin row", async () => {
    const filename = join(directory, "triggers.sqlite");
    await migrated(filename);
    const db = new Database(filename);
    try {
      db.prepare("INSERT INTO ai_document_origins VALUES('DEFAULT','journal','J1','t')").run();
      expect(() => db.prepare("UPDATE ai_document_origins SET created_at='u'").run()).toThrow(
        /immutable ai document origin/,
      );
      expect(() => db.prepare("DELETE FROM ai_document_origins").run()).toThrow(
        /immutable ai document origin/,
      );
      expect(db.prepare("SELECT * FROM ai_document_origins").all()).toEqual([
        { company_id: "DEFAULT", document_kind: "journal", document_id: "J1", created_at: "t" },
      ]);
    } finally {
      db.close();
    }
  });
});
