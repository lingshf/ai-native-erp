// QUO-01: the quote routes over the real service and SQLite ledger: status codes, response
// shapes and the trade-document error keys the GUI reads.
import { randomUUID } from "node:crypto";
import { copyFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, onTestFinished } from "vitest";
import {
  type ApplicationServices,
  JournalService,
  TradeDocumentService,
  TradeQuoteService,
} from "@erp/core/application";
import { createApi } from "../../src/http/index.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { journalTools } from "../../src/storage/journals.ts";
import { orderLine, seedTradeTemplate } from "../support/trade-ledger.ts";

let templateDirectory: string, template: string;
beforeAll(async () => {
  templateDirectory = await mkdtemp(join(tmpdir(), "erp-quo01-http-template-"));
  template = join(templateDirectory, "template.sqlite");
  await seedTradeTemplate(template);
});
afterAll(async () => {
  if (templateDirectory) await rm(templateDirectory, { recursive: true, force: true });
});

/** The quote service on a fresh ledger whose server clock reads `today` (a UTC business day). */
async function quoteServices(today = "2026-03-20"): Promise<ApplicationServices["tradeQuotes"]> {
  const directory = await mkdtemp(join(tmpdir(), "erp-quo01-http-"));
  const filename = join(directory, "ledger.sqlite");
  await copyFile(template, filename);
  const store = createMasterDataStore({ filename });
  onTestFinished(async () => {
    await store.close();
    await rm(directory, { recursive: true, force: true });
  });
  const orders = new TradeDocumentService(
    store,
    new JournalService(store, journalTools),
    journalTools,
  );
  return new TradeQuoteService(store, orders, {
    ...journalTools,
    now: () => `${today}T12:00:00.000Z`,
  });
}

async function startApi(tradeQuotes?: ApplicationServices["tradeQuotes"]) {
  const api = await createApi({
    environment: { ERP_PORT: "0" },
    allowPortZero: true,
    webRoot: join(tmpdir(), `erp-missing-web-${randomUUID()}`),
    logError: () => undefined,
    ...(tradeQuotes ? { tradeQuotes } : {}),
  });
  onTestFinished(() => api.close());
  const host = new URL(await api.listen()).host;
  return (method: "GET" | "POST" | "PUT", url: string, payload?: object) =>
    api.server.inject({ method, url, headers: { host }, ...(payload ? { payload } : {}) });
}

const command = {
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
const convert = { company: "DEFAULT", orderId: "SO-1", orderDate: "2026-03-20" };

describe("QUO-01 quote routes", () => {
  it("adds, previews, lists, reads and converts a quote", async () => {
    const send = await startApi(await quoteServices());
    const preview = await send("POST", "/api/v1/trade/quotes/preview", command);
    expect(preview.statusCode, preview.body).toBe(200);

    const created = await send("POST", "/api/v1/trade/quotes", command);
    expect(created.statusCode, created.body).toBe(201);
    expect(created.json()).toMatchObject({ quoteId: "Q-1", orderId: null, status: "open" });

    const list = await send("GET", "/api/v1/trade/quotes?company=DEFAULT&limit=10");
    expect(list.json()).toMatchObject({
      items: [{ quoteId: "Q-1", gross: 11300, status: "open" }],
      nextCursor: null,
    });

    const order = await send("POST", "/api/v1/trade/quotes/Q-1/convert", convert);
    expect(order.statusCode, order.body).toBe(201);
    expect(order.json()).toMatchObject({ orderId: "SO-1", side: "AR", orderDate: "2026-03-20" });

    const detail = await send("GET", "/api/v1/trade/quotes/Q-1?company=DEFAULT");
    expect(detail.json()).toMatchObject({ quoteId: "Q-1", orderId: "SO-1", status: "converted" });
  });

  it("answers 409 expired on quoteId once the business day passes validUntil", async () => {
    const send = await startApi(await quoteServices("2026-04-01"));
    await send("POST", "/api/v1/trade/quotes", command);
    const late = await send("POST", "/api/v1/trade/quotes/Q-1/convert", convert);
    expect(late.statusCode).toBe(409);
    expect(late.json()).toMatchObject({
      fieldErrors: [{ path: "quoteId", messageKey: "api.error.tradeDocument.expired" }],
    });
    const detail = await send("GET", "/api/v1/trade/quotes/Q-1?company=DEFAULT");
    expect(detail.json()).toMatchObject({ orderId: null, status: "expired" });
  });

  it("answers a second conversion with 409 on quoteId", async () => {
    const send = await startApi(await quoteServices());
    await send("POST", "/api/v1/trade/quotes", command);
    await send("POST", "/api/v1/trade/quotes/Q-1/convert", convert);
    const again = await send("POST", "/api/v1/trade/quotes/Q-1/convert", {
      ...convert,
      orderId: "SO-2",
    });
    expect(again.statusCode).toBe(409);
    expect(again.json()).toMatchObject({
      fieldErrors: [{ path: "quoteId", messageKey: "api.error.tradeDocument.converted" }],
    });
  });

  it("answers an order date after validUntil with 400 on orderDate", async () => {
    const send = await startApi(await quoteServices());
    await send("POST", "/api/v1/trade/quotes", command);
    const late = await send("POST", "/api/v1/trade/quotes/Q-1/convert", {
      ...convert,
      orderDate: "2026-04-01",
    });
    expect(late.statusCode).toBe(400);
    expect(late.json()).toMatchObject({
      fieldErrors: [{ path: "orderDate", messageKey: "api.error.tradeDocument.expired" }],
    });
  });

  it("rejects a quoteId in the convert body and unknown methods", async () => {
    const send = await startApi(await quoteServices());
    const extra = await send("POST", "/api/v1/trade/quotes/Q-1/convert", {
      ...convert,
      quoteId: "Q-1",
    });
    expect(extra.statusCode).toBe(400);
    const put = await send("PUT", "/api/v1/trade/quotes");
    expect(put.statusCode).toBe(405);
    expect(put.headers.allow).toBe("GET, POST");
  });

  it("answers 503 without a quote service", async () => {
    const send = await startApi();
    expect((await send("GET", "/api/v1/trade/quotes?company=DEFAULT&limit=10")).statusCode).toBe(
      503,
    );
    expect((await send("GET", "/api/v1/trade/business-day")).statusCode).toBe(503);
  });

  // D659: forms default to the server's business day, so a quote saved with the defaults is open
  // and converts even when the browser's local date is still the day before.
  it("serves the business day; a quote dated and valid only on it is open and converts", async () => {
    const send = await startApi(await quoteServices("2026-11-29"));
    const day = await send("GET", "/api/v1/trade/business-day");
    expect(day.statusCode).toBe(200);
    expect(day.json()).toEqual({ businessDay: "2026-11-29" });
    const onDay = { quoteDate: "2026-11-29", validUntil: "2026-11-29" };
    const created = await send("POST", "/api/v1/trade/quotes", { ...command, ...onDay });
    expect(created.json()).toMatchObject({ status: "open" });
    const order = await send("POST", "/api/v1/trade/quotes/Q-1/convert", {
      ...convert,
      orderDate: "2026-11-29",
    });
    expect(order.statusCode).toBe(201);
    expect((await send("POST", "/api/v1/trade/business-day", {})).statusCode).toBe(405);
  });
});
