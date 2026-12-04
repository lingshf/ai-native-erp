import { afterEach, expect, it, vi } from "vitest";
import {
  JournalService,
  TradeDocumentService,
  TradeQuoteService,
  type AiPort,
} from "@erp/core/application";
import { aiIntentRedirects } from "@erp/core/contracts/ai-intent";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import {
  askIntent,
  intentBody,
  intentFixture,
  postJson,
  type IntentFixture,
} from "../support/ai-intent.ts";
import type { TradeWrite } from "@erp/core/domain";
import { configWindow } from "../support/trade-ledger.ts";
import { d865Order, d865Quote, seedD865 } from "../support/ai-intent-trade.ts";

// AI-07 AC2/AC3/AC4 (D865): an AP quote is invalid, preview rejections keep the direct preview's
// codes, and payment, receipt and stocktake prompts are redirected without any preview.
let fixture: IntentFixture | undefined;
afterEach(async () => {
  await fixture?.close();
  fixture = undefined;
  vi.restoreAllMocks();
});

async function seeded(port: AiPort, provider: "copilot" | "demo") {
  const target = await intentFixture(port, provider, false);
  fixture = target;
  await seedD865(target);
  return target;
}
/** A fake model that answers with the queued strings in order (copilot mode). */
const scripted = (...answers: object[]): AiPort => ({
  complete: async () => JSON.stringify(answers.shift()),
});
const line = { product: "P", quantity: "10", unitPrice: "20" };

/** The direct preview's field error, in the intent's `{path, code}` form. */
async function directIssue(target: IntentFixture, path: string, command: object) {
  const response = await postJson(target, path, command);
  expect(response.status).toBe(400);
  const body = (await response.json()) as { fieldErrors: { path: string; messageKey: string }[] };
  return body.fieldErrors.map((error) => ({
    path: error.path.split(".").map((part) => (/^\d+$/u.test(part) ? Number(part) : part)),
    code: error.messageKey,
  }));
}

it("refuses an AP quote: a quote is always a sale (AC2)", async () => {
  const target = await seeded(
    scripted({ kind: "quote", side: "AP", party: "S", lines: [line] }),
    "copilot",
  );
  expect(await askIntent(target, intentBody("给供应商报价"))).toEqual({
    status: "invalid",
    kind: "quote",
    issues: [{ path: ["side"], code: "invalid" }],
  });
}, 60_000);

it("keeps the direct preview's codes for a party of the wrong side and an inactive product (AC3)", async () => {
  const target = await seeded(
    scripted(
      { kind: "order", side: "AP", party: "C", lines: [line] },
      { kind: "quote", party: "C", lines: [line] },
    ),
    "copilot",
  );
  const wrongSide = await askIntent(target, intentBody("下一张采购订单"));
  const orderIssues = await directIssue(target, "/api/v1/trade/orders/preview", {
    ...d865Order("PO-DIRECT"),
    party: "C",
  });
  expect(orderIssues).not.toEqual([]);
  expect(wrongSide).toEqual({ status: "invalid", kind: "order", issues: orderIssues });

  const product = await target.trade.get("AI", "tradeProduct", "P");
  await target.trade.save({ ...product, company: "AI", active: false, expectedRevision: 1 });
  const inactive = await askIntent(target, intentBody("给客户报价"));
  // P is now outside the context; the line still carries P's own default tax code (V13).
  const quoteIssues = await directIssue(target, "/api/v1/trade/quotes/preview", {
    ...d865Quote("QU-DIRECT"),
    lines: [{ ...line, ...d865Quote("").lines[0] }],
  });
  expect(quoteIssues).not.toEqual([]);
  expect(inactive).toEqual({ status: "invalid", kind: "quote", issues: quoteIssues });
}, 60_000);

// AI-11 (D881 AC4): the stocktake rows moved to ai-intent-count-workflow.test.ts; a stocktake is
// now a count candidate and only its submission or approval is redirected.
// AI-13 (D906, D889 precedent): a payment or receipt is now a settlement candidate (its happy
// path is AI-13 AC2, its redirects AC5). What stays here: it is never an order, quote, invoice or
// journal, even when it names an order or quote; saving or reversing it is still redirected.
it("never previews a payment or receipt as an order, quote, invoice or journal (AC4)", async () => {
  const previews = [
    vi.spyOn(JournalService.prototype, "preview"),
    vi.spyOn(TradeDocumentService.prototype, "preview"),
    vi.spyOn(TradeDocumentService.prototype, "previewOrder"),
    vi.spyOn(TradeQuoteService.prototype, "previewQuote"),
  ];
  const target = await seeded(new DemoAiAdapter(), "demo");
  for (const prompt of [
    "给供应商 S 付款 1000",
    "收到客户 C 的收款",
    "Pay supplier S",
    "Record a customer receipt",
    "Pay the supplier for purchase order PO-1",
    "按采购订单 PO-1 给供应商付款",
    "Record the customer receipt for sales order SO-1",
    "收到销售订单 SO-1 的收款",
    "收到报价 QU-1 对应的收款",
  ])
    expect(await askIntent(target, intentBody(prompt)), prompt).toMatchObject({
      status: "invalid",
      kind: "settlement",
    });
  for (const [prompt, language] of [
    ["冲销这笔付款", "zh"],
    ["Reverse the supplier payment", "en"],
  ] as const)
    expect(await askIntent(target, intentBody(prompt)), prompt).toEqual({
      status: "unsupported",
      reason: aiIntentRedirects[language].settlementWorkflow,
    });
  for (const preview of previews) expect(preview).not.toHaveBeenCalled();
}, 60_000);

/** Reviewer scenario: A05 sorts first and 20 earlier products fill the context, leaving P out. */
async function crowdOut(target: IntentFixture) {
  const base = { company: "AI", active: true, expectedRevision: 0 };
  const product = (await target.trade.get("AI", "tradeProduct", "P")).data;
  const writes = [
    {
      ...base,
      kind: "taxCode",
      code: "A05",
      data: {
        ...configWindow,
        mode: "ordinary",
        deductiblePercent: "100",
        inputAccount: "1400",
        outputAccount: "2200",
        rates: [{ id: "R05", from: "2026-01-01", to: "2026-12-31", ratePercent: "5" }],
      },
    },
    ...Array.from({ length: 20 }, (_, index) => ({
      ...base,
      kind: "tradeProduct",
      code: `A${String(index + 1).padStart(2, "0")}`,
      data: { ...product, name: `Earlier ${index + 1}`, allowedTaxCodes: ["A05"] },
    })),
  ] as TradeWrite[];
  for (const write of writes) await target.trade.save(write);
  for (const code of ["S", "C"]) {
    const party = await target.trade.get("AI", "tradeParty", code);
    const data = { ...party.data, allowedTaxCodes: ["A05", "V13"] };
    await target.trade.save({ ...party, data, company: "AI", expectedRevision: 1 } as TradeWrite);
  }
}

it("reads an out-of-context product's own default tax code, as the direct preview does", async () => {
  const target = await seeded(
    scripted(
      { kind: "order", side: "AP", party: "S", lines: [line] },
      { kind: "quote", party: "C", lines: [{ ...line, quantity: "5", unitPrice: "30" }] },
    ),
    "copilot",
  );
  await crowdOut(target);
  const order = (await askIntent(target, intentBody("下一张采购订单"))) as Record<string, never>;
  expect(order.status, JSON.stringify(order)).toBe("candidate");
  const orderId = (order.previewCommand as { orderId: string }).orderId;
  expect(order.previewCommand).toEqual(d865Order(orderId));
  const directOrder = await postJson(target, "/api/v1/trade/orders/preview", d865Order(orderId));
  expect(await directOrder.json()).toEqual(order.preview);

  const quote = (await askIntent(target, intentBody("给客户报价"))) as Record<string, never>;
  expect(quote.status, JSON.stringify(quote)).toBe("candidate");
  const quoteId = (quote.previewCommand as { quoteId: string }).quoteId;
  expect(quote.previewCommand).toEqual(d865Quote(quoteId));
  const directQuote = await postJson(target, "/api/v1/trade/quotes/preview", d865Quote(quoteId));
  expect(await directQuote.json()).toEqual(quote.preview);
}, 60_000);
