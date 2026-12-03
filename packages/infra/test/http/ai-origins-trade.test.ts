// AI-10 (D870) AC3–AC5: the user-reported "AI drafted" label on invoices, orders and quotes over
// the real routes and SQLite ledger. The label sits outside the command: it never enters the
// fingerprint, command hash or idempotent identity, and a replay keeps the first write's label.
import { randomUUID } from "node:crypto";
import { copyFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import type { LightMyRequestResponse } from "fastify";
import { afterAll, beforeAll, describe, expect, it, onTestFinished } from "vitest";
import { JournalService, TradeDocumentService, TradeQuoteService } from "@erp/core/application";
import type { TradeInvoiceCommand } from "@erp/core/contracts";
import { createApi } from "../../src/http/index.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { journalTools } from "../../src/storage/journals.ts";
import { invoice, line, order, orderLine, seedTradeTemplate } from "../support/trade-ledger.ts";

let templateDirectory: string, template: string;
beforeAll(async () => {
  templateDirectory = await mkdtemp(join(tmpdir(), "erp-ai10-trade-template-"));
  template = join(templateDirectory, "template.sqlite");
  await seedTradeTemplate(template);
});
afterAll(async () => {
  if (templateDirectory) await rm(templateDirectory, { recursive: true, force: true });
});

type Send = (
  method: "GET" | "POST",
  url: string,
  payload?: object,
) => Promise<LightMyRequestResponse>;

/** A fresh copy of the seeded trade ledger behind the real routes. */
async function tradeApi(): Promise<{ send: Send; filename: string }> {
  const directory = await mkdtemp(join(tmpdir(), "erp-ai10-trade-"));
  const filename = join(directory, "ledger.sqlite");
  await copyFile(template, filename);
  const store = createMasterDataStore({ filename });
  const tools = { ...journalTools, now: () => "2026-03-20T12:00:00.000Z" };
  const tradeDocs = new TradeDocumentService(store, new JournalService(store, tools), tools);
  const tradeQuotes = new TradeQuoteService(store, tradeDocs, tools);
  const api = await createApi({
    environment: { ERP_PORT: "0" },
    allowPortZero: true,
    webRoot: join(tmpdir(), `erp-missing-web-${randomUUID()}`),
    logError: () => undefined,
    tradeDocs,
    tradeQuotes,
  });
  onTestFinished(async () => {
    await api.close();
    await store.close();
    await rm(directory, { recursive: true, force: true });
  });
  const host = new URL(await api.listen()).host;
  const send: Send = (method, url, payload) =>
    api.server.inject({ method, url, headers: { host }, ...(payload ? { payload } : {}) });
  return { send, filename };
}

const company = "company=DEFAULT";
const read = <T>(filename: string, sql: string, ...params: unknown[]) => {
  const db = new Database(filename, { readonly: true });
  try {
    return db.prepare(sql).all(...params) as T[];
  } finally {
    db.close();
  }
};
const origins = (filename: string) =>
  read<{ document_kind: string; document_id: string }>(
    filename,
    "SELECT document_kind, document_id FROM ai_document_origins ORDER BY document_kind, document_id",
  );

const invoiceCommands: Record<"AP" | "AR", () => TradeInvoiceCommand> = {
  AP: () => invoice(),
  AR: () => invoice({ side: "AR", party: "C1", lines: [line({ product: "CONSULT" })] }),
};

async function postInvoice(send: Send, command: TradeInvoiceCommand, aiFilled?: boolean) {
  const preview = await send("POST", "/api/v1/trade/invoices/preview", command);
  expect(preview.statusCode, preview.body).toBe(200);
  const body = {
    command,
    fingerprint: preview.json().fingerprint,
    idempotencyKey: randomUUID(),
    confirmation: "POST",
  };
  const first = await send("POST", "/api/v1/trade/invoices", { ...body, ...flag(aiFilled) });
  expect(first.statusCode, first.body).toBe(201);
  return { body, receipt: first.json() };
}
const flag = (aiFilled?: boolean) => (aiFilled === undefined ? {} : { aiFilled });

async function invoiceLabels(send: Send, documentId: string) {
  const detail = (await send("GET", `/api/v1/trade/invoices/${documentId}?${company}`)).json();
  const page = (await send("GET", `/api/v1/trade/invoices?${company}&limit=50`)).json();
  const row = page.items.find((item: { documentId: string }) => item.documentId === documentId);
  return [detail.aiFilled, row.aiFilled];
}

describe("AI-10 invoices (AC3, AC5)", () => {
  it.each(["AP", "AR"] as const)(
    "%s: a labelled post reads true; a replay with false keeps it",
    async (side) => {
      const { send, filename } = await tradeApi();
      const command = invoiceCommands[side]();
      const { body, receipt } = await postInvoice(send, command, true);
      expect(await invoiceLabels(send, command.documentId)).toEqual([true, true]);
      const replay = await send("POST", "/api/v1/trade/invoices", { ...body, aiFilled: false });
      expect(replay.json()).toEqual(receipt);
      expect(await invoiceLabels(send, command.documentId)).toEqual([true, true]);
      expect(origins(filename)).toEqual([
        { document_kind: "tradeInvoice", document_id: command.documentId },
      ]);
    },
  );

  it.each(["AP", "AR"] as const)(
    "%s: an unlabelled post reads false; a replay with true keeps it",
    async (side) => {
      const { send, filename } = await tradeApi();
      const command = invoiceCommands[side]();
      const { body, receipt } = await postInvoice(send, command, false);
      const replay = await send("POST", "/api/v1/trade/invoices", { ...body, aiFilled: true });
      expect(replay.json()).toEqual(receipt);
      expect(await invoiceLabels(send, command.documentId)).toEqual([false, false]);
      expect(origins(filename)).toEqual([]);
    },
  );

  it("rejects aiFilled on the strict preview request", async () => {
    const { send } = await tradeApi();
    const command = { ...invoiceCommands.AP(), aiFilled: true };
    const preview = await send("POST", "/api/v1/trade/invoices/preview", command);
    expect(preview.statusCode).toBe(400);
  });

  it("accepts one preview fingerprint with either label on two identical ledgers", async () => {
    const command = invoiceCommands.AP();
    const [left, right] = [await tradeApi(), await tradeApi()];
    const preview = await left.send("POST", "/api/v1/trade/invoices/preview", command);
    const body = {
      command,
      fingerprint: preview.json().fingerprint,
      idempotencyKey: randomUUID(),
      confirmation: "POST",
    };
    const labelled = await left.send("POST", "/api/v1/trade/invoices", { ...body, aiFilled: true });
    const plain = await right.send("POST", "/api/v1/trade/invoices", { ...body, aiFilled: false });
    expect([labelled.statusCode, plain.statusCode]).toEqual([201, 201]);
    expect(labelled.json()).toEqual(plain.json());
    expect(await invoiceLabels(left.send, command.documentId)).toEqual([true, true]);
    expect(await invoiceLabels(right.send, command.documentId)).toEqual([false, false]);
  });
});

const quote = {
  company: "DEFAULT",
  quoteId: "Q-1",
  party: "C1",
  currency: "CNY",
  quoteDate: "2026-03-01",
  validUntil: "2026-03-31",
  priceIncludesTax: false,
  rounding: "line",
  lines: [{ ...orderLine("L1", "2", "50.00"), product: "CONSULT" }],
};
const saved = [
  {
    kind: "order",
    path: "/api/v1/trade/orders",
    command: order(),
    detail: `/api/v1/trade/orders/PO-1?${company}`,
    hash: "SELECT command_hash AS hash FROM trade_orders WHERE order_id = 'PO-1'",
  },
  {
    kind: "quote",
    path: "/api/v1/trade/quotes",
    command: quote,
    detail: `/api/v1/trade/quotes/Q-1?${company}`,
    hash: "SELECT command_hash AS hash FROM trade_quotes WHERE quote_id = 'Q-1'",
  },
];

/** The detail label and the page row label of the only saved document. */
async function savedLabels(send: Send, path: string, detail: string) {
  const page = (await send("GET", `${path}?${company}&limit=10`)).json();
  return [(await send("GET", detail)).json().aiFilled, page.items[0].aiFilled];
}

describe("AI-10 orders and quotes (AC4)", () => {
  it.each(saved)("$kind: the label reads true and a replay keeps it", async (doc) => {
    const { send, filename } = await tradeApi();
    const created = await send("POST", doc.path, { ...doc.command, aiFilled: true });
    expect(created.statusCode, created.body).toBe(201);
    expect(created.json().aiFilled).toBe(true);
    const replay = await send("POST", doc.path, { ...doc.command, aiFilled: false });
    expect(replay.json()).toEqual(created.json());
    expect(await savedLabels(send, doc.path, doc.detail)).toEqual([true, true]);
    expect(origins(filename)).toHaveLength(1);
  });

  it.each(saved)("$kind: an unlabelled save stays false through a labelled replay", async (doc) => {
    const { send, filename } = await tradeApi();
    const created = await send("POST", doc.path, doc.command);
    const replay = await send("POST", doc.path, { ...doc.command, aiFilled: true });
    expect(replay.json()).toEqual(created.json());
    expect(await savedLabels(send, doc.path, doc.detail)).toEqual([false, false]);
    expect(origins(filename)).toEqual([]);
  });

  it.each(saved)("$kind: the stored command hash ignores the label", async (doc) => {
    const [labelled, plain] = [await tradeApi(), await tradeApi()];
    await labelled.send("POST", doc.path, { ...doc.command, aiFilled: true });
    await plain.send("POST", doc.path, doc.command);
    const [left] = read<{ hash: string }>(labelled.filename, doc.hash);
    const [right] = read<{ hash: string }>(plain.filename, doc.hash);
    expect(left.hash).toMatch(/^[0-9a-f]{64}$/u);
    expect(left).toEqual(right);
  });

  it.each(saved)("$kind: the preview endpoint rejects aiFilled", async (doc) => {
    const { send } = await tradeApi();
    const preview = await send("POST", `${doc.path}/preview`, { ...doc.command, aiFilled: true });
    expect(preview.statusCode).toBe(400);
  });
});
