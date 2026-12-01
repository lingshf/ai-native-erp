// FX-02 acceptance 2 (fx design §13.6): the shared posted ledger the migration is proven on, and
// the reconciliation and ageing outputs (O) compared before and after migration 025.
import { randomUUID } from "node:crypto";
import Database from "better-sqlite3";
import {
  JournalService,
  TradeDocumentService,
  type FxSettingsInput,
} from "@erp/core/application";
import type { TradeSettlementCommand } from "@erp/core/domain";
import { journalTools } from "../../src/storage/journals.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { tradeReportingRepository } from "../../src/storage/trade-reporting.ts";
import { invoice, line, seedTradeTemplate, tradeSteps, type TradeLedger } from "./trade-ledger.ts";

export const fxCutoff = "2026-07-31";
export const fxAgeingDate = "2026-08-15";
const july = { accountingDate: "2026-07-01", documentDate: "2026-07-01", taxDate: "2026-07-01" };

async function settle(ledger: TradeLedger, command: TradeSettlementCommand) {
  const preview = await ledger.service.previewSettlement(command);
  await ledger.service.confirmSettlement({
    command,
    fingerprint: preview.fingerprint,
    idempotencyKey: randomUUID(),
    confirmation: "POST",
  });
}

/** Posted AP and AR invoices, a partial receipt, an applied AR advance and an AP credit note. */
async function postBaseline(ledger: TradeLedger): Promise<void> {
  const { post, act, actionHeader, current } = tradeSteps(ledger);
  const purchase = invoice(july);
  const sale = invoice({ ...july, side: "AR", party: "C1", lines: [line({ product: "CONSULT" })] });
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
    dimensions: {},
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

/** Reconciliation at the cutoff and the ageing report, read straight from storage at any version. */
export async function reportingOutputs(filename: string) {
  const raw = new Database(filename, { readonly: true });
  try {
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

/** An FX settings revision booking gains and losses to two posted accounts of the ledger. */
export function fxSettingsInput(filename: string, effectiveFrom: string): FxSettingsInput {
  const [gain, loss] = accountsByUse(filename).used;
  return {
    realizedGain: gain,
    realizedLoss: loss,
    unrealizedGain: gain,
    unrealizedLoss: loss,
    effectiveFrom,
  };
}
