// AI-10 (D870): origin rows written by real labelled saves of all four kinds each point at an
// existing document (the table has no foreign key, so the write path must guarantee it), and every
// changed read finds a document's label by primary key — `EXPLAIN QUERY PLAN` never SCANs
// ai_document_origins (the Bench's substitute evidence for order, quote and quote-page reads).
import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { JournalService, TradeDocumentService, TradeQuoteService } from "@erp/core/application";
import type { TradeInvoiceCommand } from "@erp/core/domain";
import { journalTools } from "../../src/storage/journals.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { closeDraft } from "../support/close-checklist.ts";
import { readOnly } from "../support/migration-rows.ts";
import { invoice, line, order, orderLine, seedTradeTemplate } from "../support/trade-ledger.ts";

const company = "DEFAULT";
const quoteLine = { ...orderLine("L1", "2", "50.00"), product: "CONSULT" };
const documentTables = {
  journal: ["journal_entries", "id"],
  tradeInvoice: ["trade_documents", "document_id"],
  tradeOrder: ["trade_orders", "order_id"],
  tradeQuote: ["trade_quotes", "quote_id"],
} as const;

function services(filename: string) {
  const store = createMasterDataStore({ filename });
  const tools = { ...journalTools, now: () => "2026-04-25T12:00:00.000Z" };
  const journals = new JournalService(store, journalTools);
  const trade = new TradeDocumentService(store, journals, journalTools);
  return { store, journals, trade, quotes: new TradeQuoteService(store, trade, tools) };
}
type Services = ReturnType<typeof services>;

/** A labelled draft posted to a labelled journal, and a second labelled draft left unposted. */
async function saveLabelledJournals({ journals }: Services) {
  const { draft } = await journals.saveDraft(company, closeDraft("2026-01-20"), true);
  const { fingerprint } = await journals.preview(company, draft);
  const posted = await journals.confirm({
    company,
    draftId: draft.id,
    revision: draft.revision,
    fingerprint,
    idempotencyKey: randomUUID(),
    confirmation: "POST",
  });
  const kept = await journals.saveDraft(company, closeDraft("2026-01-21"), true);
  return { journal: posted.journalIds[0], draft: kept.draft.id };
}

/** One labelled AP and AR invoice, order PO-1 and quote Q-1. */
async function saveLabelledTrade({ trade, quotes }: Services) {
  const post = async (command: TradeInvoiceCommand) => {
    const { fingerprint } = await trade.preview(command);
    const key = randomUUID();
    return trade.confirm({
      command,
      fingerprint,
      idempotencyKey: key,
      confirmation: "POST",
      aiFilled: true,
    });
  };
  const ap = await post(invoice());
  const ar = await post(
    invoice({ side: "AR", party: "C1", lines: [line({ product: "CONSULT" })] }),
  );
  await trade.createOrder(order(), true);
  const quote = { company, quoteId: "Q-1", party: "C1", currency: "CNY", lines: [quoteLine] };
  const terms = { priceIncludesTax: false, rounding: "line" } as const;
  await quotes.createQuote(
    { ...quote, ...terms, quoteDate: "2026-04-25", validUntil: "2026-04-30" },
    true,
  );
  return { ap: ap.documentId, ar: ar.documentId };
}

async function saveLabelled(services: Services) {
  return { ...(await saveLabelledJournals(services)), ...(await saveLabelledTrade(services)) };
}
type Saved = Awaited<ReturnType<typeof saveLabelled>>;

let directory: string, filename: string, saved: Saved;
beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), "erp-ai10-storage-"));
  filename = join(directory, "ledger.sqlite");
  await seedTradeTemplate(filename);
  const writer = services(filename);
  try {
    saved = await saveLabelled(writer);
  } finally {
    await writer.store.close();
  }
}, 60_000);
afterAll(async () => {
  if (directory) await rm(directory, { recursive: true, force: true });
});
afterEach(() => {
  vi.restoreAllMocks();
});

/** Every SQL text the storage prepares while `read` runs on a new store. */
async function preparedDuring(read: (services: Services) => Promise<unknown>) {
  const statements: string[] = [];
  const prepare = Database.prototype.prepare;
  vi.spyOn(Database.prototype, "prepare").mockImplementation(function (
    this: Database.Database,
    sql,
  ) {
    statements.push(sql);
    return prepare.call(this, sql);
  });
  const reader = services(filename);
  try {
    await read(reader);
  } finally {
    await reader.store.close();
    vi.restoreAllMocks();
  }
  return statements;
}

const keywords = new Set([
  "WHERE",
  "ON",
  "JOIN",
  "INDEXED",
  "ORDER",
  "GROUP",
  "LIMIT",
  "CROSS",
  "LEFT",
]);
/** `table` and every alias `sql` gives it; plan lines name an aliased table by its alias. */
const namesOf = (sql: string, table: string) => [
  table,
  ...[...sql.matchAll(new RegExp(`\\b${table}\\s+(?:AS\\s+)?(\\w+)`, "giu"))]
    .map((match) => match[1] ?? "")
    .filter((alias) => !keywords.has(alias.toUpperCase())),
];

/** The plan lines of `sql` that read `table`, every parameter bound to NULL. */
const planLines = (sql: string, table: string) =>
  readOnly(filename, (db) => {
    const parameters = sql.replace(/'[^']*'/gu, "").match(/\?/gu)?.length ?? 0;
    const plan = db.prepare(`EXPLAIN QUERY PLAN ${sql}`).all(...Array(parameters).fill(null)) as {
      detail: string;
    }[];
    const reads = new RegExp(`^(SCAN|SEARCH) (${namesOf(sql, table).join("|")})\\b`, "u");
    return plan.map((row) => row.detail).filter((detail) => reads.test(detail));
  });

describe("AI-10 ai_document_origins", () => {
  it("points every origin row written by a labelled save at an existing document", () => {
    const rows = readOnly(filename, (db) =>
      Object.entries(documentTables).map(([kind, [table, id]]) => ({
        kind,
        ...(db
          .prepare(
            `SELECT count(*) AS labelled,coalesce(sum(NOT EXISTS(SELECT 1 FROM ${table} d WHERE d.company_id=o.company_id AND d.${id}=o.document_id)),0) AS orphans FROM ai_document_origins o WHERE document_kind=?`,
          )
          .get(kind) as object),
      })),
    );
    expect(rows).toEqual([
      { kind: "journal", labelled: 1, orphans: 0 },
      { kind: "tradeInvoice", labelled: 2, orphans: 0 },
      { kind: "tradeOrder", labelled: 1, orphans: 0 },
      { kind: "tradeQuote", labelled: 1, orphans: 0 },
    ]);
    expect(
      readOnly(filename, (db) =>
        db
          .prepare("SELECT document_id FROM ai_document_origins ORDER BY document_id")
          .pluck()
          .all(),
      ),
    ).toEqual(expect.arrayContaining([saved.journal, saved.ap, saved.ar, "PO-1", "Q-1"]));
  });

  const page = { limit: 50 };
  const origins = "ai_document_origins";
  // A journal draft carries its label inline, so its reads must find the draft row by key instead.
  const readers: [string, string, (s: Services) => Promise<{ aiFilled?: boolean }>][] = [
    [
      "journal page",
      origins,
      (s) =>
        s.journals
          .list(company, "posted", page)
          .then((p) => p.items.find((i) => i.id === saved.journal)),
    ],
    [
      "journal entry",
      origins,
      (s) => s.journals.entry(company, saved.journal).then((e) => e.entry),
    ],
    ["journal draft", "journal_drafts", (s) => s.journals.draft(company, saved.draft)],
    ["invoice detail", origins, (s) => s.trade.detail(company, saved.ap)],
    ["invoice page", origins, (s) => s.trade.list(company, page).then((p) => p.items[0])],
    [
      "invoice page by party",
      origins,
      (s) => s.trade.list(company, { ...page, party: "C1" }).then((p) => p.items[0]),
    ],
    ["order detail", origins, (s) => s.trade.order(company, "PO-1")],
    ["order page", origins, (s) => s.trade.listOrders(company, page).then((p) => p.items[0])],
    [
      "order page by status",
      origins,
      (s) => s.trade.listOrders(company, { ...page, invoicing: "none" }).then((p) => p.items[0]),
    ],
    ["quote", origins, (s) => s.quotes.quote(company, "Q-1")],
    ["quote page", origins, (s) => s.quotes.listQuotes(company, page).then((p) => p.items[0])],
  ];
  it.each(readers)(
    "%s finds the label in %s by primary key, never by a scan",
    async (_, table, read) => {
      let labelled: { aiFilled?: boolean } | undefined;
      const statements = (await preparedDuring(async (s) => (labelled = await read(s)))).filter(
        (sql) => sql.includes(table) && /\bai_filled\b|ai_document_origins/u.test(sql),
      );
      expect(labelled?.aiFilled).toBe(true);
      expect(statements.length).toBeGreaterThan(0);
      for (const sql of statements) {
        const lines = planLines(sql, table);
        expect(lines.length, sql).toBeGreaterThan(0);
        for (const detail of lines)
          expect(detail, sql).toMatch(
            /^SEARCH \w+( AS \w+)? USING (PRIMARY KEY|INDEX sqlite_autoindex_\w+_1) \(/u,
          );
      }
    },
  );
});
