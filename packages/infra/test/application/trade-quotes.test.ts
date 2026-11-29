// QUO-01: sales quotes on the real SQLite ledger. A quote is stored once, lists with its totals and
// converts to exactly one sales order, priced afresh on the order date.
import { copyFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { JournalService, TradeDocumentService, TradeQuoteService } from "@erp/core/application";
import type { TradeQuoteCommand, TradeQuoteConvertCommand } from "@erp/core/domain";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { journalTools } from "../../src/storage/journals.ts";
import { order, orderLine, seedTradeTemplate } from "../support/trade-ledger.ts";

let templateDirectory: string, template: string, directory: string;
let store: ReturnType<typeof createMasterDataStore>;
let orders: TradeDocumentService, quotes: TradeQuoteService;
// The server's business day is the UTC date of its clock; tests move it explicitly.
let today: string;
const clock = { ...journalTools, now: () => `${today}T23:59:59.000Z` };
beforeAll(async () => {
  templateDirectory = await mkdtemp(join(tmpdir(), "erp-quo01-template-"));
  template = join(templateDirectory, "template.sqlite");
  await seedTradeTemplate(template);
});
afterAll(async () => {
  if (templateDirectory) await rm(templateDirectory, { recursive: true, force: true });
});
beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), "erp-quo01-"));
  const filename = join(directory, "ledger.sqlite");
  await copyFile(template, filename);
  store = createMasterDataStore({ filename });
  today = "2026-03-20";
  orders = new TradeDocumentService(store, new JournalService(store, journalTools), journalTools);
  quotes = new TradeQuoteService(store, orders, clock);
});
afterEach(async () => {
  await store?.close();
  if (directory) await rm(directory, { recursive: true, force: true });
});

// VAT is 13% until 2026-03-14 and 9% from 2026-03-15; Q-1 straddles the change.
function quote(changes: Partial<TradeQuoteCommand> = {}): TradeQuoteCommand {
  return {
    company: "DEFAULT",
    quoteId: "Q-1",
    party: "C1",
    currency: "CNY",
    quoteDate: "2026-03-01",
    validUntil: "2026-03-31",
    priceIncludesTax: false,
    rounding: "line",
    lines: [{ ...orderLine("L1", "2", "50.00"), product: "CONSULT" }],
    ...changes,
  };
}
function conversion(changes: Partial<TradeQuoteConvertCommand> = {}): TradeQuoteConvertCommand {
  return {
    company: "DEFAULT",
    quoteId: "Q-1",
    orderId: "SO-1",
    orderDate: "2026-03-20",
    ...changes,
  };
}
const issue = (path: string, rule: string, code = "INVALID_INPUT") => ({
  code,
  issue: { path, rule },
});

describe("QUO-01 creating quotes", () => {
  it("stores the quote with its priced lines, lists its totals and replays identical retries", async () => {
    const created = await quotes.createQuote(quote());
    expect(created).toMatchObject({ quoteId: "Q-1", orderId: null, status: "open" });
    expect(created.lines).toMatchObject([{ lineNo: 1, net: 10000, tax: 1300, gross: 11300 }]);
    expect(await quotes.quote("DEFAULT", "Q-1")).toEqual(created);
    expect(await quotes.createQuote(quote())).toEqual(created);

    const { commandHash: _, lines: __, ...header } = created;
    expect(await quotes.listQuotes("DEFAULT", { limit: 10 })).toEqual({
      items: [{ ...header, lineCount: 1, net: 10000, tax: 1300, gross: 11300 }],
      nextCursor: null,
    });
  });

  it("rejects a different command under a taken quote number", async () => {
    await quotes.createQuote(quote());
    await expect(quotes.createQuote(quote({ validUntil: "2026-04-30" }))).rejects.toMatchObject(
      issue("quoteId", "duplicate", "CONFLICT"),
    );
  });

  it("previews the same amounts without reserving the quote number", async () => {
    const preview = await quotes.previewQuote(quote());
    expect(preview.lines).toMatchObject([{ net: 10000, tax: 1300, gross: 11300 }]);
    await expect(quotes.quote("DEFAULT", "Q-1")).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("rejects a validity that ends before the quote date and a supplier as party", async () => {
    await expect(quotes.createQuote(quote({ validUntil: "2026-02-28" }))).rejects.toMatchObject(
      issue("validUntil", "validity"),
    );
    await expect(quotes.createQuote(quote({ party: "V1" }))).rejects.toMatchObject({
      issue: { rule: "party" },
    });
  });

  it("pages by quote number with a cursor", async () => {
    for (const quoteId of ["Q-3", "Q-1", "Q-2"]) await quotes.createQuote(quote({ quoteId }));
    const first = await quotes.listQuotes("DEFAULT", { limit: 2 });
    expect(first.items.map((item) => item.quoteId)).toEqual(["Q-1", "Q-2"]);
    expect(first.nextCursor).toBe("Q-2");
    const second = await quotes.listQuotes("DEFAULT", { limit: 2, cursor: "Q-2" });
    expect(second).toMatchObject({ items: [{ quoteId: "Q-3" }], nextCursor: null });
  });
});

describe("QUO-01 converting quotes", () => {
  beforeEach(async () => {
    await quotes.createQuote(quote());
  });

  it("creates a sales order priced on its order date and links it to the quote", async () => {
    const created = await quotes.convertQuote(conversion());
    expect(created).toMatchObject({ orderId: "SO-1", side: "AR", party: "C1" });
    expect(created.orderDate).toBe("2026-03-20");
    expect(created.lines).toMatchObject([{ lineId: "L1", net: 10000, tax: 900, gross: 10900 }]);
    expect(await orders.order("DEFAULT", "SO-1")).toEqual(created);
    expect(await quotes.quote("DEFAULT", "Q-1")).toMatchObject({ orderId: "SO-1" });
  });

  it("returns the same order for an identical retry and refuses a second conversion", async () => {
    const created = await quotes.convertQuote(conversion());
    expect(await quotes.convertQuote(conversion())).toEqual(created);
    await expect(quotes.convertQuote(conversion({ orderId: "SO-2" }))).rejects.toMatchObject(
      issue("quoteId", "converted", "CONFLICT"),
    );
    await expect(orders.order("DEFAULT", "SO-2")).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("converts once when two different conversions race", async () => {
    const results = await Promise.allSettled([
      quotes.convertQuote(conversion({ orderId: "SO-A" })),
      quotes.convertQuote(conversion({ orderId: "SO-B" })),
    ]);
    expect(results.map((result) => result.status).sort()).toEqual(["fulfilled", "rejected"]);
    const page = await orders.listOrders("DEFAULT", { limit: 10 });
    expect(page.items).toHaveLength(1);
  });

  it("reads a quote as open through its last valid day and expired from the next business day", async () => {
    today = "2026-03-31";
    expect(await quotes.quote("DEFAULT", "Q-1")).toMatchObject({ status: "open" });
    today = "2026-04-01";
    expect(await quotes.quote("DEFAULT", "Q-1")).toMatchObject({ status: "expired" });
    const page = await quotes.listQuotes("DEFAULT", { limit: 10 });
    expect(page.items).toMatchObject([{ quoteId: "Q-1", status: "expired" }]);
  });

  it("refuses an expired quote even for an order date within its validity, writing nothing", async () => {
    today = "2026-04-01";
    await expect(quotes.convertQuote(conversion())).rejects.toMatchObject(
      issue("quoteId", "expired", "CONFLICT"),
    );
    expect((await orders.listOrders("DEFAULT", { limit: 10 })).items).toEqual([]);
    expect(await quotes.quote("DEFAULT", "Q-1")).toMatchObject({
      orderId: null,
      status: "expired",
    });
  });

  it("still replays a conversion made before the quote expired", async () => {
    const created = await quotes.convertQuote(conversion());
    today = "2026-04-01";
    expect(await quotes.convertQuote(conversion())).toEqual(created);
    expect(await quotes.quote("DEFAULT", "Q-1")).toMatchObject({ status: "converted" });
  });

  it("rejects order dates outside the validity and leaves the quote open", async () => {
    await expect(
      quotes.convertQuote(conversion({ orderDate: "2026-04-01" })),
    ).rejects.toMatchObject(issue("orderDate", "expired"));
    await expect(
      quotes.convertQuote(conversion({ orderDate: "2026-02-28" })),
    ).rejects.toMatchObject(issue("orderDate", "validity"));
    expect(await quotes.quote("DEFAULT", "Q-1")).toMatchObject({ orderId: null });
  });

  it("rejects a taken order number without converting the quote", async () => {
    await orders.createOrder(order({ orderId: "SO-1", orderDate: "2026-03-02" }));
    await expect(quotes.convertQuote(conversion())).rejects.toMatchObject(
      issue("orderId", "duplicate", "CONFLICT"),
    );
    expect(await quotes.quote("DEFAULT", "Q-1")).toMatchObject({ orderId: null });
  });

  it("reports an unknown quote as not found", async () => {
    await expect(quotes.convertQuote(conversion({ quoteId: "Q-9" }))).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });
});
