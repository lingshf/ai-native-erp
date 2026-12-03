// FX-02 acceptance 2 (fx design §13.6): the shared posted ledger the migration is proven on, and
// the reconciliation and ageing outputs (O) compared before and after migration 025.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import Database from "better-sqlite3";
import {
  DimensionService,
  JournalService,
  TradeDocumentService,
  type FxSettingsInput,
  type MasterDataStore,
} from "@erp/core/application";
import type { TradeSettlementCommand } from "@erp/core/domain";
import { journalTools } from "../../src/storage/journals.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import {
  ageingCacheMigrationVersion,
  fxAmountsMigrationVersion,
  fxUnrealizedStorageMigrationVersion,
} from "../../src/storage/migrations.ts";
import { tradeReportingRepository } from "../../src/storage/trade-reporting.ts";
import { invoice, line, seedTradeTemplate, tradeSteps, type TradeLedger } from "./trade-ledger.ts";

export const fxCutoff = "2026-07-31";
export const fxAgeingDate = "2026-08-15";
const july = { accountingDate: "2026-07-01", documentDate: "2026-07-01", taxDate: "2026-07-01" };
/** The two dimension combinations §13.6 asks for, each spanning both fictional dimensions. */
export const fxDimensionCombinations = [
  { DEPT: "D1", PROJ: "P1" },
  { DEPT: "D2", PROJ: "P2" },
] as const;
const second = fxDimensionCombinations[1];

async function defineDimensions(store: MasterDataStore): Promise<void> {
  const dimensions = new DimensionService(store);
  const range = { revision: 0, active: true, from: "2026-01-01", to: "2026-12-31" };
  for (const [dimension, values] of [
    ["DEPT", ["D1", "D2"]],
    ["PROJ", ["P1", "P2"]],
  ] as const) {
    await dimensions.save("DEFAULT", {
      ...range,
      kind: "dimension",
      code: dimension,
      name: dimension,
    });
    for (const code of values)
      await dimensions.save("DEFAULT", { ...range, kind: "value", dimension, code, name: code });
  }
}
/** One line per combination. */
const linesOf = (product: string) =>
  fxDimensionCombinations.map((dimensions, index) =>
    line({ lineId: `L${index + 1}`, product, dimensions }),
  );

async function settle(ledger: TradeLedger, command: TradeSettlementCommand) {
  const preview = await ledger.service.previewSettlement(command);
  await ledger.service.confirmSettlement({
    command,
    fingerprint: preview.fingerprint,
    idempotencyKey: randomUUID(),
    confirmation: "POST",
  });
}

/**
 * Posted AP and AR invoices with a line in each dimension combination, a partial receipt, an
 * applied AR advance and an AP credit note.
 */
async function postBaseline(ledger: TradeLedger): Promise<void> {
  const { post, act, actionHeader, current } = tradeSteps(ledger);
  const purchase = invoice({ ...july, lines: linesOf("RENT") });
  const sale = invoice({ ...july, side: "AR", party: "C1", lines: linesOf("CONSULT") });
  await post(purchase);
  await post(sale);
  await settle(ledger, {
    company: "DEFAULT",
    paymentId: randomUUID(),
    side: "AR",
    party: "C1",
    currency: "CNY",
    ...july,
    items: [{ itemId: sale.documentId, revision: 1, gross: 5000, takeDiscount: false }],
  });
  const advance = await act({
    ...actionHeader(),
    ...july,
    kind: "advance",
    side: "AR",
    party: "C1",
    currency: "CNY",
    gross: 2000,
    dimensions: second,
  });
  await act({
    ...actionHeader(),
    ...july,
    kind: "apply",
    sourceId: advance.receipt.actionId,
    sourceRevision: 1,
    targetId: sale.documentId,
    targetRevision: (await current(sale.documentId)).revision,
    gross: 2000,
  });
  await act({
    ...actionHeader(),
    ...july,
    kind: "credit",
    invoiceId: purchase.documentId,
    revision: (await current(purchase.documentId)).revision,
    lines: [{ sourceLineId: "L1", quantity: "2" }],
  });
}

/** Builds the §13.6 ledger at the latest version and leaves nothing in the write-ahead log. */
export async function fxBaselineLedger(filename: string): Promise<void> {
  await seedTradeTemplate(filename);
  const store = createMasterDataStore({ filename });
  try {
    await defineDimensions(store);
    const journals = new JournalService(store, journalTools);
    const service = new TradeDocumentService(store, journals, journalTools);
    await postBaseline({ filename, journals, service });
  } finally {
    await store.close();
  }
  const db = new Database(filename);
  try {
    db.pragma("wal_checkpoint(TRUNCATE)");
  } finally {
    db.close();
  }
}

// Before migration 026 the reports' foreign-item branch names side tables the file lacks, so
// SQLite could not prepare them. Empty connection-local TEMP stand-ins let the current code read
// an older schema without touching the file; accounting-currency rows never reach them anyway.
const sideTableStandIns = `
  CREATE TEMP TABLE fx_item_amounts(company_id,item_id,gross_acc_minor);
  CREATE TEMP TABLE fx_settlement_amounts(company_id,settlement_id,item_id,hist_acc_minor);
  CREATE TEMP TABLE fx_action_item_amounts(company_id,action_id,item_id,hist_acc_minor);
  CREATE TEMP TABLE fx_unrealized_entries(company_id,item_id,pl_account,dimension_key,effective_date,
    amount_acc_minor);`;
// Before migration 030 the U balances are a connection-local TEMP view over the U entries.
const unrealizedBalancesStandIn = `CREATE TEMP VIEW fx_unrealized_balances AS
  SELECT company_id,item_id,pl_account,dimension_key,sum(amount_acc_minor) amount_acc_minor
  FROM fx_unrealized_entries GROUP BY company_id,item_id,pl_account,dimension_key
  HAVING sum(amount_acc_minor)<>0`;
// Before migration 035 (PERF-AGE) the reads find its cache as TEMP objects built by its own
// table, view and backfill SQL; the triggers are left out, since nothing is written here.
const ageingCacheStandIn = () =>
  readFileSync(
    new URL("../../migrations/sqlite/035-open-item-month-balances.sql", import.meta.url),
    "utf8",
  )
    .split("CREATE TRIGGER")[0]
    ?.replace("CREATE TABLE", "CREATE TEMP TABLE")
    .replace("CREATE VIEW", "CREATE TEMP VIEW") ?? "";

/** Reconciliation at the cutoff and the ageing report, read straight from storage at any version. */
export async function reportingOutputs(filename: string) {
  const raw = new Database(filename, { readonly: true });
  try {
    const version = raw.prepare("SELECT max(version) FROM schema_migrations").pluck().get();
    if (Number(version) < fxAmountsMigrationVersion) raw.exec(sideTableStandIns);
    if (Number(version) < fxUnrealizedStorageMigrationVersion) raw.exec(unrealizedBalancesStandIn);
    if (Number(version) < ageingCacheMigrationVersion) raw.exec(ageingCacheStandIn());
    const repo = tradeReportingRepository({
      query: async (sql, values = []) =>
        raw.prepare(sql).all(...values) as Record<string, unknown>[],
    });
    return {
      reconciliation: await repo.tradeReconciliation("DEFAULT", fxCutoff),
      ageing: await repo.tradeReport("DEFAULT", {}, fxCutoff, fxAgeingDate, { limit: 500 }),
    };
  } finally {
    raw.close();
  }
}

/** Non-control accounts of DEFAULT with and without posted journal lines, read from the ledger. */
export function accountsByUse(filename: string): { used: string[]; unused: string[] } {
  const db = new Database(filename, { readonly: true });
  try {
    const accounts = (used: string) =>
      db
        .prepare(
          `SELECT code FROM accounts a WHERE company_id='DEFAULT' AND purpose<>'control' AND ${used} EXISTS (SELECT 1 FROM journal_lines l WHERE l.company_id=a.company_id AND l.account_code=a.code) ORDER BY code`,
        )
        .pluck()
        .all() as string[];
    return { used: accounts(""), unused: accounts("NOT") };
  } finally {
    db.close();
  }
}

/** The first ordinary revenue and expense accounts of DEFAULT. */
function profitAndLossAccounts(filename: string): { gain: string; loss: string } {
  const db = new Database(filename, { readonly: true });
  try {
    const first = db.prepare(
      "SELECT MIN(code) FROM accounts WHERE company_id='DEFAULT' AND purpose='general' AND category=?",
    );
    return {
      gain: first.pluck().get("REVENUE") as string,
      loss: first.pluck().get("EXPENSE") as string,
    };
  } finally {
    db.close();
  }
}

/** An FX settings revision booking gains to a revenue and losses to an expense account (§6.5). */
export function fxSettingsInput(filename: string, effectiveFrom: string): FxSettingsInput {
  const { gain, loss } = profitAndLossAccounts(filename);
  return {
    realizedGain: gain,
    realizedLoss: loss,
    unrealizedGain: gain,
    unrealizedLoss: loss,
    effectiveFrom,
  };
}
