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
  // P is now outside the context, so the line carries the first listed tax code (V13).
  const quoteIssues = await directIssue(target, "/api/v1/trade/quotes/preview", {
    ...d865Quote("QU-DIRECT"),
    lines: [{ ...line, ...d865Quote("").lines[0] }],
  });
  expect(quoteIssues).not.toEqual([]);
  expect(inactive).toEqual({ status: "invalid", kind: "quote", issues: quoteIssues });
}, 60_000);

it("redirects payment, receipt and stocktake prompts in both languages, with no preview (AC4)", async () => {
  const previews = [
    vi.spyOn(JournalService.prototype, "preview"),
    vi.spyOn(TradeDocumentService.prototype, "preview"),
    vi.spyOn(TradeDocumentService.prototype, "previewOrder"),
    vi.spyOn(TradeQuoteService.prototype, "previewQuote"),
  ];
  const target = await seeded(new DemoAiAdapter(), "demo");
  for (const [prompt, language, reason] of [
    ["给供应商 S 付款 1000", "zh", "settlement"],
    ["收到客户 C 的收款", "zh", "settlement"],
    ["月末盘点库存", "zh", "stocktake"],
    ["Pay supplier S", "en", "settlement"],
    ["Record a customer receipt", "en", "settlement"],
    ["Run the month-end stocktake", "en", "stocktake"],
  ] as const)
    expect(await askIntent(target, intentBody(prompt)), prompt).toEqual({
      status: "unsupported",
      reason: aiIntentRedirects[language][reason],
    });
  for (const preview of previews) expect(preview).not.toHaveBeenCalled();
}, 60_000);
