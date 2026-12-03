import { expect, it } from "vitest";
import { executorAiReads } from "../../src/ai-composition.ts";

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
    },
    journals: { preview: sentinel("journalPreview") },
    tradeDocs: { preview: sentinel("invoicePreview"), previewOrder: sentinel("previewOrder") },
    tradeQuotes: { previewQuote: sentinel("previewQuote") },
  } as Services;
  const { intent } = executorAiReads(services);
  expect(intent.orderPreview).toBe(services.tradeDocs.previewOrder);
  expect(intent.quotePreview).toBe(services.tradeQuotes.previewQuote);
  expect(intent.invoicePreview).toBe(services.tradeDocs.preview);
  expect(intent.journalPreview).toBe(services.journals.preview);
  expect(intent.orderPreview).not.toBe(intent.quotePreview);
});
