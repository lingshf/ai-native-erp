// AI-10 AC8 (D870): journals written by the legacy import and by the teaching-sample generator
// never carry the AI-drafted label.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import Database from "better-sqlite3";
import { JournalService } from "@erp/core/application";
import { expect, it } from "vitest";
import { checkLegacyReconciliation, confirmLegacyReconciliation } from "../src/legacy/reconcile.ts";
import { LegacyImportSnapshot, type ImportChoices } from "../src/legacy/import-plan.ts";
import { createMasterDataStore } from "../src/storage/master-data.ts";
import { journalTools } from "../src/storage/journals.ts";
import { executeLegacyImport } from "../src/storage/legacy-import.ts";
import { legacyFixture } from "./support/legacy-fixture.mjs";
import { startTextbookApiAt } from "./support/textbook-http.ts";

const choices: ImportChoices = {
  drafts: "import-as-draft",
  receipts: "archive-only",
  "source-events": "archive-only",
  "transfer-queue": "archive-only",
  seals: "archive-only",
  audit: "archive-only",
};

function column(file: string, sql: string): unknown[] {
  const db = new Database(file, { readonly: true, fileMustExist: true });
  try {
    return db.prepare(sql).pluck().all();
  } finally {
    db.close();
  }
}

/** Every origin row and draft flag in `file` is absent, so any read DTO derives `aiFilled: false`. */
function expectNoLabels(file: string) {
  expect(column(file, "SELECT count(*) FROM ai_document_origins")).toEqual([0]);
  expect(column(file, "SELECT count(*) FROM journal_drafts WHERE ai_filled <> 0")).toEqual([0]);
}

it("labels no journal or draft written by the legacy import", async (t) => {
  const f = legacyFixture(t, { tradeControls: false });
  const target = join(f.directory, "imported.sqlite");
  const snapshot = new LegacyImportSnapshot(f.target, f.manifest);
  f.readers.push(snapshot);
  await executeLegacyImport(snapshot, { target, choices });
  expectNoLabels(target);
  // Storage opens an imported ledger only once its reconciliation is confirmed.
  const { knownDifferencesSha256 } = await checkLegacyReconciliation(snapshot, target);
  const confirmation = join(f.directory, "confirmation.json");
  writeFileSync(confirmation, JSON.stringify({ knownDifferencesSha256 }));
  expect((await confirmLegacyReconciliation(snapshot, target, confirmation)).verdict).toBe("pass");

  const store = createMasterDataStore({ filename: target });
  t.onTestFinished(() => store.close());
  const journals = new JournalService(store, journalTools);
  const companies = column(target, "SELECT DISTINCT company_id FROM journal_entries") as string[];
  expect(companies.length).toBeGreaterThan(0);
  for (const company of companies) {
    const { items } = await journals.list(company, "posted", { limit: 100 });
    expect(items.length).toBeGreaterThan(0);
    expect(items.map((item) => item.aiFilled)).not.toContain(true);
    expect((await journals.entry(company, items[0].id)).entry.aiFilled).toBe(false);
  }
  const drafts = column(target, "SELECT company_id || ' ' || id FROM journal_drafts") as string[];
  expect(drafts.length).toBeGreaterThan(0);
  for (const [company, id] of drafts.map((pair) => pair.split(" ")))
    expect((await journals.draft(company, id)).aiFilled).toBe(false);
});

it("labels no journal the teaching-sample generator posts", async () => {
  const { call, filename } = await startTextbookApiAt();
  const { companies } = await call("POST", "/api/v1/demo/textbook", {});
  for (const { company } of companies) {
    const page = await call(
      "GET",
      `/api/v1/journals?company=${company.code}&status=posted&limit=100`,
    );
    expect(page.items.length).toBeGreaterThan(0);
    expect(page.items.map((item: { aiFilled: boolean }) => item.aiFilled)).not.toContain(true);
    const { entry } = await call(
      "GET",
      `/api/v1/journals/${page.items[0].id}?company=${company.code}`,
    );
    expect(entry.aiFilled).toBe(false);
  }
  expectNoLabels(filename);
}, 30_000);
