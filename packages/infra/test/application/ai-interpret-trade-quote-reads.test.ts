// AI-17 (D1012, D1016): the `tradeQuote` context reads the quote and its AI origin once each, plus
// fixed metadata lookups — the company, and the currency only for a foreign quote — for the money
// scale. The count is the same for a 1-line and a 12-line quote: no per-line read (real SQLite).
import { copyFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, expect, it } from "vitest";
import {
  JournalService,
  type MasterDataRepository,
  readInterpretContext,
  TradeDocumentService,
  TradeQuoteService,
} from "@erp/core/application";
import { journalTools } from "../../src/storage/journals.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { orderLine, seedTradeTemplate } from "../support/trade-ledger.ts";

const clock = { now: () => "2026-03-10T08:00:00.000Z" };
let templateDirectory: string, directory: string, template: string;
let store: ReturnType<typeof createMasterDataStore>;
beforeAll(async () => {
  templateDirectory = await mkdtemp(join(tmpdir(), "erp-ai17-reads-template-"));
  template = join(templateDirectory, "template.sqlite");
  await seedTradeTemplate(template);
});
afterAll(async () => {
  if (templateDirectory) await rm(templateDirectory, { recursive: true, force: true });
});
beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), "erp-ai17-reads-"));
  const filename = join(directory, "ledger.sqlite");
  await copyFile(template, filename);
  store = createMasterDataStore({ filename });
  const orders = new TradeDocumentService(
    store,
    new JournalService(store, journalTools),
    journalTools,
  );
  const quotes = new TradeQuoteService(store, orders, journalTools);
  const lines = (count: number) =>
    Array.from({ length: count }, (_line, at) => ({
      ...orderLine(`L${at + 1}`, "1", "10.00"),
      product: "CONSULT",
    }));
  const quote = (quoteId: string, count: number) => ({
    company: "DEFAULT",
    quoteId,
    party: "C1",
    currency: "CNY",
    quoteDate: "2026-03-01",
    validUntil: "2099-12-31",
    priceIncludesTax: false,
    rounding: "line" as const,
    lines: lines(count),
  });
  await quotes.createQuote(quote("QT-ONE", 1));
  await quotes.createQuote(quote("QT-TWELVE", 12));
});
afterEach(async () => {
  await store?.close();
  if (directory) await rm(directory, { recursive: true, force: true });
});

/** Every repository method the read calls, in order; `foreign` relabels the quote as USD. */
async function readsFor(quoteId: string, foreign = false) {
  const calls: string[] = [];
  const counted = (inner: MasterDataRepository) =>
    new Proxy(inner, {
      get(target, name, receiver) {
        const value = Reflect.get(target, name, receiver);
        if (typeof value !== "function") return value;
        return async (...args: unknown[]) => {
          calls.push(String(name));
          if (foreign && name === "currency") return { code: "USD", scale: 2 };
          const result = await value.apply(target, args);
          return foreign && name === "tradeQuote" ? { ...result, currency: "USD" } : result;
        };
      },
    });
  const input = {
    company: "DEFAULT",
    month: "2026-03",
    scope: { kind: "tradeQuote" as const, quoteId },
    teaching: false,
    language: "en" as const,
  };
  const context = await store.read((repo) => readInterpretContext(counted(repo), input, clock));
  return { calls, context };
}

const local = ["tradeQuote", "aiOrigin", "company"];

it("D1016 a 1-line and a 12-line quote make the same three reads: quote, AI origin, company", async () => {
  const one = await readsFor("QT-ONE");
  const twelve = await readsFor("QT-TWELVE");
  expect(one.context).toMatchObject({ lineCount: 1, omittedLines: 0, status: "open" });
  expect(twelve.context).toMatchObject({ lineCount: 12, omittedLines: 2, status: "open" });
  expect(one.calls).toEqual(local);
  expect(twelve.calls).toEqual(local);
});

it("D1016 a foreign quote adds exactly one currency lookup, whatever its line count", async () => {
  const foreign = [...local, "currency"];
  expect((await readsFor("QT-ONE", true)).calls).toEqual(foreign);
  expect((await readsFor("QT-TWELVE", true)).calls).toEqual(foreign);
});
