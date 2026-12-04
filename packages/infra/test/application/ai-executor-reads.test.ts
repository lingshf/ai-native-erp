import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { executorAiReads } from "../../src/ai-composition.ts";
import { SqliteExecutor } from "../../src/workers/executor.ts";
import { seedIntentFile } from "../support/ai-intent-file.ts";

type Services = Parameters<typeof executorAiReads>[0];
const sentinel = <T>(name: string) =>
  Object.defineProperty(async () => name, "name", { value: name }) as unknown as T;

// AI-07 (D865) AC9: the production intent reads reuse the Worker's order and quote previews.
it("binds the intent order and quote previews to the Worker's trade previews", () => {
  const services = {
    aiContext: {
      draft: sentinel("draft"),
      explain: sentinel("explain"),
      intent: sentinel("intent"),
      interpret: sentinel("interpret"),
      budgetDraft: sentinel("budgetDraft"),
      intentTaxCodes: sentinel("intentTaxCodes"),
    },
    journals: { preview: sentinel("journalPreview") },
    tradeDocs: {
      preview: sentinel("invoicePreview"),
      previewOrder: sentinel("previewOrder"),
      openItems: sentinel("openItems"),
      previewSettlement: sentinel("previewSettlement"),
    },
    fx: { currency: sentinel("currency") },
    tradeQuotes: { previewQuote: sentinel("previewQuote") },
    inventoryCounts: { previewDraft: sentinel("previewDraft") },
  } as Services;
  const { intent } = executorAiReads(services);
  expect(intent.orderPreview).toBe(services.tradeDocs.previewOrder);
  expect(intent.quotePreview).toBe(services.tradeQuotes.previewQuote);
  expect(intent.invoicePreview).toBe(services.tradeDocs.preview);
  expect(intent.journalPreview).toBe(services.journals.preview);
  expect(intent.productTaxCodes).toBe(services.aiContext.intentTaxCodes);
  expect(intent.orderPreview).not.toBe(intent.quotePreview);
  // AI-11 (D881) AC9: the count preview is the Worker's read-only count check.
  expect(intent.countPreview).toBe(services.inventoryCounts.previewDraft);
  // AI-13 (D906) AC10: the settlement reads are the Worker's open items, settlement preview and currency.
  expect(intent.settlementItems).toBe(services.tradeDocs.openItems);
  expect(intent.settlementPreview).toBe(services.tradeDocs.previewSettlement);
  expect(intent.settlementCurrency).toBe(services.fx.currency);
});

// D865 AC3 (review): the out-of-context tax-code read runs over the real Worker lanes and applies
// the same default rule as the context; a product that does not exist is absent.
it("reads products' default tax codes over the Worker, as the intent context does", async () => {
  const directory = await mkdtemp(join(tmpdir(), "erp-ai-executor-reads-"));
  const filename = join(directory, "intent.sqlite");
  let executor: SqliteExecutor | undefined;
  try {
    await seedIntentFile(filename);
    executor = await SqliteExecutor.create({ filename, readers: 2 });
    const { intent } = executorAiReads(executor.services());
    const input = { company: "DEFAULT", month: "2026-01", prompt: "订单" };
    const listed = Object.fromEntries(
      (await intent.context(input)).products.map((product) => [product.code, product.taxCode]),
    );
    const read = await intent.productTaxCodes("DEFAULT", "2026-01", ["RENT", "WAGE", "NOPE"]);
    expect(read).toEqual({ RENT: listed.RENT, WAGE: listed.WAGE });
    expect(Object.values(read).every((code) => typeof code === "string")).toBe(true);
    // AI-11 AC9: the count preview runs over the Worker and keeps the submit check's refusal.
    const draft = { company: "DEFAULT", countDate: "2026-01-31" };
    await expect(
      intent.countPreview({ ...draft, lines: [{ product: "RENT", countedQuantity: "1" }] }),
    ).rejects.toMatchObject({ reason: "INVENTORY_COUNT_PRODUCT_INVALID" });
  } finally {
    await executor?.close();
    await rm(directory, { recursive: true, force: true });
  }
}, 60_000);
