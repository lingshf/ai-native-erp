import { z } from "zod";
import { journalDraftSchema, journalPreviewSchema } from "./journals.ts";
import {
  tradeInvoiceCommandSchema,
  tradeInvoicePreviewSchema,
  tradeOrderCommandSchema,
  tradeOrderPreviewSchema,
  tradeSettlementCommandSchema,
  tradeSettlementPreviewSchema,
} from "./trade-documents.ts";
import { tradeQuoteCommandSchema } from "./trade-quotes.ts";

// AI-02 (D851): `POST /api/v1/ai/intent`. A subpath export (D814): it stays out of the barrel and
// out of the first screen; the request body is `aiRequestSchema` from the AI assistant contract.
const explanation = z.string().max(2000);
const decimal = /^\d{1,16}(?:\.\d{1,4})?$/u;
export const aiIntentIssueSchema = z.strictObject({
  path: z.array(z.union([z.string().max(60), z.number().int().min(0).max(99)])).max(8),
  code: z.string().min(1).max(100),
  // AI-11 (D887): a stocktake rejection's reason and product state, as the direct submit's params;
  // AI-13 (D915): the open total a settlement amount exceeded.
  params: z
    .union([
      z.strictObject({
        reason: z.string().min(1).max(60),
        productState: z.string().max(20).optional(),
      }),
      z.strictObject({ total: z.string().regex(decimal) }),
    ])
    .optional(),
});
const micros = z.number().int().min(-Number.MAX_SAFE_INTEGER).max(Number.MAX_SAFE_INTEGER);
// AI-11 (D881): the checked count sheet; the counts page gives it a new id, the user any surplus cost.
const countCandidateSchema = z.strictObject({
  status: z.literal("candidate"),
  kind: z.literal("count"),
  target: z.strictObject({ page: z.literal("inventoryCounts") }),
  draft: z.strictObject({
    countDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/u),
    lines: z
      .array(
        z.strictObject({ product: z.string().min(1).max(60), countedQuantity: z.string().max(40) }),
      )
      .min(1)
      .max(20),
  }),
  preview: z.strictObject({
    lines: z
      .array(
        z.strictObject({
          product: z.string().min(1).max(60),
          bookQuantityMicros: micros,
          countedQuantityMicros: micros,
          differenceMicros: micros,
          needsSurplusCost: z.boolean(),
        }),
      )
      .min(1)
      .max(20),
    shortageLines: z.number().int().min(0).max(20),
    surplusLines: z.number().int().min(0).max(20),
  }),
  explanation,
});
// AI-13 (D906, D915): the allocated settlement without its preview-only `paymentId`, and one card
// row per settled item (number, due date, open and settled amount, whether in part).
export const settlementCandidateSchema = z.strictObject({
  status: z.literal("candidate"),
  kind: z.literal("settlement"),
  target: z.strictObject({ page: z.literal("tradeSettlements") }),
  command: tradeSettlementCommandSchema.omit({ paymentId: true }),
  previewOnly: z.tuple([z.literal("paymentId")]),
  amount: z.string().regex(decimal),
  lines: z
    .array(
      z.strictObject({
        externalNo: z.string().max(60),
        dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/u),
        openGross: z.string().regex(decimal),
        gross: z.string().regex(decimal),
        partial: z.boolean(),
      }),
    )
    .min(1)
    .max(50),
  preview: tradeSettlementPreviewSchema,
  explanation,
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
  countCandidateSchema,
  settlementCandidateSchema,
  z.strictObject({
    status: z.literal("invalid"),
    kind: z.enum(["journal", "invoice", "order", "quote", "count", "settlement"]).nullable(),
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

/**
 * AI-11 (D881 ③): the reason for submitting, approving, cancelling or rejecting a count; AI-13
 * (D906 ⑤) for saving, posting, cancelling or reversing a settlement. Payments and receipts
 * themselves are settlement candidates now (AI-07's redirect is gone).
 */
export const aiIntentRedirects = {
  zh: {
    settlementWorkflow: "核销的保存与冲销请在核销页操作，AI 不代办",
    countWorkflow: "盘点的提交与审批请在库存页的盘点中操作，AI 不代办",
  },
  en: {
    settlementWorkflow:
      "Save and reverse settlements on the settlement page; AI does not do this for you",
    countWorkflow:
      "Submit and approve stocktakes under Counts on the inventory page; AI does not do this for you",
  },
} as const;

/** D851: the only prompts the demo adapter scripts in intent mode; shared by the adapter and the command bar. */
export const aiIntentDemoExamples = {
  zh: [
    "用现金支付本月房租 3,000 元",
    "向供应商赊购 10 件，单价 20",
    "赊销给客户 5 件，单价 30",
    "盘点：实盘 8 件",
    "收到客户 C 货款 2,000",
  ],
  en: [
    "Rent 3,000 in cash",
    "Buy 10 units on credit from a vendor at 20",
    "Sell 5 units on credit to a customer at 30",
    "Stocktake: 8 units counted",
    "Received 2,000 from customer C",
  ],
} as const;
