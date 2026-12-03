// AI-10 (D870, D657) migration fixture: one company with a posted journal, a journal draft, AP and
// AR invoices, AP and AR orders, an AR quote and a budget month, written with fixed ids and one
// fixed clock. It uses only APIs base 32b97ed (033) has: the same file ran there to write
// `fixtures/ai-10-base.json` (`baselineOf` on the ledger `documentLedger` built).
import Database from "better-sqlite3";
import { JournalService, TradeDocumentService, TradeQuoteService } from "@erp/core/application";
import type { JournalTools } from "@erp/core/application";
import type { TradeInvoiceCommand } from "@erp/core/domain";
import { journalTools } from "../../src/storage/journals.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { closeDraft } from "./close-checklist.ts";
import { type Columns, rowHashes, tableColumns } from "./migration-rows.ts";
import { invoice, line, order, orderLine, seedTradeTemplate } from "./trade-ledger.ts";

export const company = "DEFAULT";
const at = "2026-04-25T12:00:00.000Z";
const fixedId = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
export const ids = {
  journal: fixedId(1),
  draft: fixedId(2),
  apInvoice: fixedId(3),
  arInvoice: fixedId(4),
  apOrder: "PO-AI10",
  arOrder: "SO-AI10",
  quote: "Q-AI10",
} as const;
/** The tables whose rows the adjacent upgrade must keep, hashed whole. */
export const hashedTables = [
  "journal_entries",
  "journal_lines",
  "journal_drafts",
  "trade_documents",
  "trade_orders",
  "trade_quotes",
  "open_items",
  "ma_budget_months",
  "ma_budget_lines",
] as const;

/** Counter ids from 1001 and the fixed clock: every write and read of the fixture repeatable. */
function fixedTools(): JournalTools {
  let next = 1000;
  return { id: () => fixedId(++next), now: () => at, hash: journalTools.hash };
}

function services(filename: string) {
  const store = createMasterDataStore({ filename });
  const tools = fixedTools();
  const journals = new JournalService(store, tools);
  const trade = new TradeDocumentService(store, journals, tools);
  const quotes = new TradeQuoteService(store, trade, tools);
  return { store, journals, trade, quotes };
}
type Services = ReturnType<typeof services>;

async function writeJournals({ journals }: Services) {
  const posted = await journals.save(company, {
    ...closeDraft("2026-01-20"),
    id: ids.journal,
    sourceRef: "AI10-POSTED",
  });
  const { fingerprint } = await journals.preview(company, posted);
  await journals.confirm({
    company,
    draftId: posted.id,
    revision: posted.revision,
    fingerprint,
    idempotencyKey: fixedId(901),
    confirmation: "POST",
  });
  await journals.save(company, { ...closeDraft("2026-01-21"), id: ids.draft, sourceRef: "AI10-D" });
}

async function postInvoice({ trade }: Services, command: TradeInvoiceCommand, key: string) {
  const { fingerprint } = await trade.preview(command);
  await trade.confirm({ command, fingerprint, idempotencyKey: key, confirmation: "POST" });
}

async function writeTradeDocuments(services: Services) {
  const { trade, quotes } = services;
  const consult = { ...orderLine("OL1", "2", "50.00"), product: "CONSULT" };
  await trade.createOrder(order({ orderId: ids.apOrder }));
  await trade.createOrder(
    order({ orderId: ids.arOrder, side: "AR", party: "C1", lines: [consult] }),
  );
  const ap = invoice({ documentId: ids.apInvoice, externalInvoice: "AI10-AP" });
  await postInvoice(services, ap, fixedId(902));
  const arLine = line({ product: "CONSULT" });
  const ar = { side: "AR", party: "C1", lines: [arLine] } as const;
  await postInvoice(
    services,
    invoice({ ...ar, documentId: ids.arInvoice, externalInvoice: "AI10-AR" }),
    fixedId(903),
  );
  await quotes.createQuote({
    company,
    quoteId: ids.quote,
    party: "C1",
    currency: "CNY",
    quoteDate: "2026-04-25",
    validUntil: "2026-04-30",
    priceIncludesTax: false,
    rounding: "line",
    lines: [{ ...orderLine("L1", "3", "40.00"), product: "CONSULT" }],
  });
}

/** 033's budget month with two lines, written directly: the budget service stamps the wall clock. */
function writeBudget(filename: string) {
  const db = new Database(filename);
  try {
    db.prepare("INSERT INTO ma_budget_months VALUES(?,'2026-04',1,?)").run(company, at);
    const budgetLine = db.prepare("INSERT INTO ma_budget_lines VALUES(?,'2026-04',?,?)");
    budgetLine.run(company, "4000", 120_000);
    budgetLine.run(company, "5000", 80_000);
    // Callers copy the file, so nothing may be left in the write-ahead log.
    db.pragma("wal_checkpoint(TRUNCATE)");
  } finally {
    db.close();
  }
}

/** A new ledger at the running code's latest version holding the fixture. */
export async function documentLedger(filename: string): Promise<void> {
  await seedTradeTemplate(filename);
  const fixture = services(filename);
  try {
    await writeJournals(fixture);
    await writeTradeDocuments(fixture);
  } finally {
    await fixture.store.close();
  }
  writeBudget(filename);
}

/** Every read DTO of the fixture's documents, one by one and as pages, as JSON values. */
export async function documentReads(filename: string) {
  const { store, journals, trade, quotes } = services(filename);
  const page = { limit: 50 };
  try {
    const reads = {
      journalEntry: await journals.entry(company, ids.journal),
      journalDraft: await journals.draft(company, ids.draft),
      postedJournals: await journals.list(company, "posted", page),
      draftJournals: await journals.list(company, "draft", page),
      apInvoice: await trade.detail(company, ids.apInvoice),
      arInvoice: await trade.detail(company, ids.arInvoice),
      invoices: await trade.list(company, page),
      apOrder: await trade.order(company, ids.apOrder),
      arOrder: await trade.order(company, ids.arOrder),
      orders: await trade.listOrders(company, page),
      quote: await quotes.quote(company, ids.quote),
      quotes: await quotes.listQuotes(company, page),
    };
    return JSON.parse(JSON.stringify(reads)) as Record<keyof typeof reads, Record<string, unknown>>;
  } finally {
    await store.close();
  }
}
export type DocumentReads = Awaited<ReturnType<typeof documentReads>>;

/** The base's columns, row hashes of `hashedTables` and read DTOs of a ledger at 033. */
export async function baselineOf(filename: string) {
  const all = tableColumns(filename);
  const columns: Columns = Object.fromEntries(hashedTables.map((table) => [table, all[table]]));
  return { columns, hashes: rowHashes(filename, columns), reads: await documentReads(filename) };
}

type Items = { items: Record<string, unknown>[] };
const pageWith = (page: Record<string, unknown>, aiFilled: boolean) => ({
  ...page,
  items: (page as Items).items.map((item) => ({ ...item, aiFilled })),
});
/** `reads` with `aiFilled` set to `aiFilled` exactly where AI-10 adds it to each DTO. */
export function labelled(reads: DocumentReads, aiFilled: boolean): DocumentReads {
  const pages = ["postedJournals", "draftJournals", "invoices", "orders", "quotes"] as const;
  const details = [
    "journalDraft",
    "apInvoice",
    "arInvoice",
    "apOrder",
    "arOrder",
    "quote",
  ] as const;
  const entry = reads.journalEntry.entry as Record<string, unknown>;
  return {
    ...reads,
    journalEntry: { ...reads.journalEntry, entry: { ...entry, aiFilled } },
    ...Object.fromEntries(pages.map((key) => [key, pageWith(reads[key], aiFilled)])),
    ...Object.fromEntries(details.map((key) => [key, { ...reads[key], aiFilled }])),
  };
}
