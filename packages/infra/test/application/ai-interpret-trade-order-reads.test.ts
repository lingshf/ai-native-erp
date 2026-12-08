// AI-16 (D1008, D1014): the `tradeOrder` context reads the order and `tradeOrderInvoiced` once each,
// plus fixed metadata lookups — the company and the AI origin, and the currency only for a foreign
// order. The count is the same for a 1-line and a 12-line order: no per-line read (real SQLite).
import { copyFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, expect, it } from "vitest";
import {
  JournalService,
  type MasterDataRepository,
  readInterpretContext,
  TradeDocumentService,
} from "@erp/core/application";
import { journalTools } from "../../src/storage/journals.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { order, orderLine, seedTradeTemplate } from "../support/trade-ledger.ts";

let templateDirectory: string, directory: string, template: string;
let store: ReturnType<typeof createMasterDataStore>;
beforeAll(async () => {
  templateDirectory = await mkdtemp(join(tmpdir(), "erp-ai16-reads-template-"));
  template = join(templateDirectory, "template.sqlite");
  await seedTradeTemplate(template);
});
afterAll(async () => {
  if (templateDirectory) await rm(templateDirectory, { recursive: true, force: true });
});
beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), "erp-ai16-reads-"));
  const filename = join(directory, "ledger.sqlite");
  await copyFile(template, filename);
  store = createMasterDataStore({ filename });
  const service = new TradeDocumentService(
    store,
    new JournalService(store, journalTools),
    journalTools,
  );
  const lines = (count: number) =>
    Array.from({ length: count }, (_line, at) => orderLine(`OL${at + 1}`, "1", "10.00"));
  await service.createOrder(order({ orderId: "PO-ONE", lines: lines(1) }));
  await service.createOrder(order({ orderId: "PO-TWELVE", lines: lines(12) }));
});
afterEach(async () => {
  await store?.close();
  if (directory) await rm(directory, { recursive: true, force: true });
});

/** Every repository method the read calls, in order; `foreign` relabels the order as USD. */
async function readsFor(orderId: string, foreign = false) {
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
          return foreign && name === "tradeOrder" ? { ...result, currency: "USD" } : result;
        };
      },
    });
  const input = {
    company: "DEFAULT",
    month: "2026-01",
    scope: { kind: "tradeOrder" as const, orderId },
    teaching: false,
    language: "en" as const,
  };
  const context = await store.read((repo) => readInterpretContext(counted(repo), input));
  return { calls, context };
}

const local = ["tradeOrder", "tradeOrderInvoiced", "company", "aiOrigin"];

it("D1014 a 1-line and a 12-line order make the same four reads: two order reads, two lookups", async () => {
  const one = await readsFor("PO-ONE");
  const twelve = await readsFor("PO-TWELVE");
  expect(one.context).toMatchObject({ lineCount: 1, omittedLines: 0 });
  expect(twelve.context).toMatchObject({ lineCount: 12, omittedLines: 2 });
  expect(one.calls).toEqual(local);
  expect(twelve.calls).toEqual(local);
});

it("D1014 a foreign order adds exactly one currency lookup, whatever its line count", async () => {
  const foreign = ["tradeOrder", "tradeOrderInvoiced", "company", "currency", "aiOrigin"];
  expect((await readsFor("PO-ONE", true)).calls).toEqual(foreign);
  expect((await readsFor("PO-TWELVE", true)).calls).toEqual(foreign);
});
