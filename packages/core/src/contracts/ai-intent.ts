import { z } from "zod";
import { journalDraftSchema, journalPreviewSchema } from "./journals.ts";
import {
  tradeInvoiceCommandSchema,
  tradeInvoicePreviewSchema,
  tradeOrderCommandSchema,
  tradeOrderPreviewSchema,
} from "./trade-documents.ts";
import { tradeQuoteCommandSchema } from "./trade-quotes.ts";

// AI-02 (D851): `POST /api/v1/ai/intent`. A subpath export (D814): it stays out of the barrel and
// out of the first screen; the request body is `aiRequestSchema` from the AI assistant contract.
const explanation = z.string().max(2000);
export const aiIntentIssueSchema = z.strictObject({
  path: z.array(z.union([z.string().max(60), z.number().int().min(0).max(99)])).max(8),
  code: z.string().min(1).max(100),
});
export const aiIntentResultSchema = z.union([
  z.strictObject({
    status: z.literal("candidate"),
    kind: z.literal("journal"),
    target: z.strictObject({ page: z.literal("journals") }),
    command: journalDraftSchema,
    preview: journalPreviewSchema,
    explanation,
  }),
  z.strictObject({
    status: z.literal("candidate"),
    kind: z.literal("invoice"),
    target: z.strictObject({
      page: z.literal("tradeInvoices"),
      side: z.enum(["AP", "AR"]),
    }),
    command: tradeInvoiceCommandSchema,
    preview: tradeInvoicePreviewSchema,
    explanation,
  }),
  // AI-07 (D865 ②): `previewCommand` carries a preview-only number (named by `previewOnly`) that
  // the handoff drops, so the form opens with the number empty.
  z.strictObject({
    status: z.literal("candidate"),
    kind: z.literal("order"),
    target: z.strictObject({
      page: z.literal("tradeOrders"),
      side: z.enum(["AP", "AR"]),
    }),
    previewCommand: tradeOrderCommandSchema,
    previewOnly: z.tuple([z.literal("orderId")]),
    preview: tradeOrderPreviewSchema,
    explanation,
  }),
  z.strictObject({
    status: z.literal("candidate"),
    kind: z.literal("quote"),
    target: z.strictObject({ page: z.literal("tradeQuotes") }),
    previewCommand: tradeQuoteCommandSchema,
    previewOnly: z.tuple([z.literal("quoteId")]),
    preview: tradeOrderPreviewSchema,
    explanation,
  }),
  z.strictObject({
    status: z.literal("invalid"),
    kind: z.enum(["journal", "invoice", "order", "quote"]).nullable(),
    // The domain keeps every field issue up to 500, the last slot then `too_many_issues` (D851).
    issues: z.array(aiIntentIssueSchema).min(1).max(500),
  }),
  z.strictObject({
    status: z.literal("unsupported"),
    reason: z.string().min(1).max(2000),
  }),
]);
export type AiIntentResultDto = z.infer<typeof aiIntentResultSchema>;
export type AiIntentIssueDto = z.infer<typeof aiIntentIssueSchema>;

/** AI-07 (D865): the reasons a payment, receipt or stocktake prompt is answered `unsupported`. */
export const aiIntentRedirects = {
  zh: {
    settlement: "付款与收款请在核销页使用 ✦ AI 建议核销",
    stocktake: "盘点需走提交与审批流程，AI 暂不起草",
  },
  en: {
    settlement: "For payments and receipts, use ✦ AI suggested matches on the settlement page",
    stocktake: "Stocktakes go through submission and approval; AI does not draft them yet",
  },
} as const;

/** D851: the only prompts the demo adapter scripts in intent mode; shared by the adapter and the command bar. */
export const aiIntentDemoExamples = {
  zh: ["用现金支付本月房租 3,000 元", "向供应商赊购 10 件，单价 20", "赊销给客户 5 件，单价 30"],
  en: [
    "Rent 3,000 in cash",
    "Buy 10 units on credit from a vendor at 20",
    "Sell 5 units on credit to a customer at 30",
  ],
} as const;
