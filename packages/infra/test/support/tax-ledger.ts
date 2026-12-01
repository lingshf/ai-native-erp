// TAX-02 storage test support: a trade ledger with a tax settlement account, journals of any
// adapter and the tax settlement repository on a real SQLite connection.
import { randomUUID } from "node:crypto";
import Database from "better-sqlite3";
import { expect } from "vitest";
import {
  JournalService,
  MasterDataService,
  type TaxSettlementRepository,
  TradeDocumentService,
} from "@erp/core/application";
import type { JournalDraft } from "@erp/core/domain";
import { journalTools } from "../../src/storage/journals.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { sqliteBackend } from "../../src/storage/sqlite.ts";
import { unsettledDetailsSql } from "../../src/storage/tax-settlement-reads.ts";
import { taxSettlementRepository } from "../../src/storage/tax-settlement-writes.ts";
import type { Connection } from "../../src/storage/types.ts";
import { seedTradeTemplate, type TradeLedger, tradeSteps } from "./trade-ledger.ts";

export const company = "DEFAULT";
export const settlementAccount = "2170";
export const paymentAccount = "1000";

/** The trade template plus the tax settlement account (a TAX control liability). */
export async function seedTaxTemplate(filename: string): Promise<void> {
  await seedTradeTemplate(filename);
  const store = createMasterDataStore({ filename });
  try {
    await new MasterDataService(store).saveAccount(
      company,
      {
        code: settlementAccount,
        name: "Tax settlement",
        category: "LIABILITY",
        reportGroup: "taxLiabilities",
        controlModule: "TAX",
        purpose: "control",
        normalSide: "CREDIT",
        contraOf: null,
        active: true,
        manualAllowed: false,
      },
      0,
    );
  } finally {
    await store.close();
  }
}

/** Runs `use` on a raw writable handle of `filename`, bypassing the repository. */
export function withRawDatabase<T>(filename: string, use: (db: Database.Database) => T): T {
  const db = new Database(filename);
  try {
    return use(db);
  } finally {
    db.close();
  }
}

/** Tax design §9: raw edits of the evidence and claims fail, and claims go only by a cancel. */
export function expectRawTaxEditsRejected(filename: string): void {
  const evidence = [
    "tax_settlement_settings",
    "tax_position_events",
    "tax_statement_lines",
    "tax_statement_details",
  ];
  withRawDatabase(filename, (db) => {
    for (const table of evidence) {
      const update = db.prepare(`UPDATE ${table} SET company_id=company_id`);
      expect(() => update.run()).toThrow(/immutable tax evidence/);
      expect(() => db.prepare(`DELETE FROM ${table}`).run()).toThrow(/immutable tax evidence/);
    }
    const claims = db.prepare("UPDATE tax_detail_claims SET event_id=event_id");
    expect(() => claims.run()).toThrow(/immutable tax claim/);
    const release = db.prepare("DELETE FROM tax_detail_claims");
    expect(() => release.run()).toThrow(/released only by a cancel event/);
  });
}

/** The EXPLAIN QUERY PLAN steps of January's unsettled-details query. */
export const unsettledDetailsPlan = (filename: string): string[] =>
  withRawDatabase(filename, (db) =>
    db
      .prepare(`EXPLAIN QUERY PLAN ${unsettledDetailsSql}`)
      .all(company, "2026-01-01", "2026-01-31", "TRADE", company, company)
      .map((step) => String((step as { detail: unknown }).detail)),
  );
export const taxDateIndexStep = /^SEARCH j USING (COVERING )?INDEX journal_entries_tax_date /;

/** The source module of journal entry `entryId`, read from its receipt. */
export const entryModule = (filename: string, entryId: string): unknown =>
  withRawDatabase(filename, (db) =>
    db
      .prepare(
        "SELECT json_extract(r.result,'$.module') FROM journal_entries j JOIN receipts r ON r.company_id=j.company_id AND r.idempotency_key=j.receipt_key WHERE j.id=?",
      )
      .pluck()
      .get(entryId),
  );

/** [account, debit − credit in minor units]. */
export type NetLine = readonly [account: string, netMinor: number];

const amount = (minor: number) => (minor / 100).toFixed(2);

function journalDraft(module: string, date: string, lines: readonly NetLine[]): JournalDraft {
  return {
    id: randomUUID(),
    revision: 0,
    sourceRef: `${module}-${randomUUID()}`,
    date,
    taxDate: date,
    memo: `Fictional ${module} journal`,
    kind: "normal",
    operation: "journal",
    originalId: null,
    headerDimensions: {},
    lines: lines.map(([account, net]) => ({
      account,
      debit: net > 0 ? amount(net) : "",
      credit: net < 0 ? amount(-net) : "",
      dimensions: {},
      suspense: null,
    })),
  };
}

/** Opens `filename` with the trade steps, adapter journals and the tax repository. */
export function taxLedger(filename: string) {
  const store = createMasterDataStore({ filename });
  const journals = new JournalService(store, journalTools);
  const ledger: TradeLedger = {
    filename,
    journals,
    service: new TradeDocumentService(store, journals, journalTools),
  };

  /** Posts a balanced journal through `module`'s adapter and returns its entry id. */
  async function postJournal(module: string, date: string, lines: readonly NetLine[]) {
    const adapter = journals.adapter(module);
    const draft = await journals.save(company, journalDraft(module, date, lines));
    const { fingerprint } = await adapter.preview(company, draft);
    await adapter.confirm({
      company,
      draftId: draft.id,
      revision: draft.revision,
      fingerprint,
      idempotencyKey: randomUUID(),
      confirmation: "POST",
    });
    return draft.id;
  }

  /** Runs `use` in one committed write transaction of a raw connection. */
  async function withRepository<T>(
    use: (repository: TaxSettlementRepository, db: Connection) => Promise<T>,
  ): Promise<T> {
    const backend = sqliteBackend({ filename });
    const db = await backend.acquire(false, false);
    try {
      await db.begin();
      const result = await use(taxSettlementRepository(db), db);
      await db.commit();
      return result;
    } catch (error) {
      await db.rollback();
      throw error;
    } finally {
      await db.release();
      await backend.close();
    }
  }

  return {
    store,
    master: new MasterDataService(store),
    journals,
    steps: tradeSteps(ledger),
    postJournal,
    withRepository,
    close: () => store.close(),
  };
}
