import { z } from "zod";
import { companyCodeSchema } from "../master-data.ts";
import {
  openItemPageSchema,
  tradeActionCommandSchema,
  tradeActionConfirmSchema,
  tradeActionListSchema,
  tradeActionPreviewSchema,
  tradeActionReceiptSchema,
  tradeCompanyQuerySchema,
  tradeInvoiceCommandSchema,
  tradeInvoiceConfirmSchema,
  tradeInvoiceDetailSchema,
  tradeInvoiceListQuerySchema,
  tradeInvoicePageSchema,
  tradeInvoicePreviewSchema,
  tradeInvoiceReceiptSchema,
  tradeOrderCommandSchema,
  tradeOrderSaveSchema,
  tradeOrderInvoicingSchema,
  tradeOrderListQuerySchema,
  tradeOrderPageSchema,
  tradeOrderPreviewSchema,
  tradeOrderSchema,
  tradeSettlementCommandSchema,
  tradeSettlementConfirmSchema,
  tradeSettlementPreviewSchema,
  tradeSettlementReceiptSchema,
} from "../trade-documents.ts";
import { openItemFilterSchema } from "../trade-open-items.ts";
import { tradeOpenApiParts } from "./trade-parts.ts";

const { ref, errors, query, pathParam } = tradeOpenApiParts;
/** The module's private `id` (z.uuidv4()), reached through an exported schema. */
const id = tradeInvoiceReceiptSchema.shape.documentId;
export const tradeDocumentsOpenApi = {
  paths: {
    "/api/v1/trade/actions/preview": {
      post: {
        operationId: "previewTradeAction",
        requestBody: { required: true, ...ref("TradeActionCommand") },
        responses: {
          200: {
            description: "Read-only typed advance, credit, application or undo plan.",
            ...ref("TradeActionPreview"),
          },
          ...errors([400, 403, 404, 405, 409, 415, 500, 503]),
        },
      },
    },
    "/api/v1/trade/actions": {
      post: {
        operationId: "confirmTradeAction",
        requestBody: { required: true, ...ref("TradeActionConfirm") },
        responses: {
          201: {
            description:
              "Atomic immutable action, two-sided balances and exact historical reversals.",
            ...ref("TradeActionReceipt"),
          },
          ...errors([400, 403, 404, 405, 409, 415, 500, 503]),
        },
      },
    },
    "/api/v1/trade/open-items/{itemId}/actions": {
      get: {
        operationId: "getTradeItemActions",
        parameters: [pathParam("itemId", id), ...query(tradeCompanyQuerySchema)],
        responses: {
          200: { description: "Immutable action and dependency chain.", ...ref("TradeActionList") },
          ...errors([400, 403, 404, 405, 500, 503]),
        },
      },
    },
    "/api/v1/trade/settlements/preview": {
      post: {
        operationId: "previewTradeSettlement",
        requestBody: { required: true, ...ref("TradeSettlementCommand") },
        responses: {
          200: {
            description: "Book settlement only; explicit discount and remaining balances.",
            ...ref("TradeSettlementPreview"),
          },
          ...errors([400, 403, 404, 405, 409, 415, 500, 503]),
        },
      },
    },
    "/api/v1/trade/settlements": {
      post: {
        operationId: "confirmTradeSettlement",
        requestBody: { required: true, ...ref("TradeSettlementConfirm") },
        responses: {
          201: {
            description:
              "Atomic GL, revision-checked balances and settlement links. Not bank payment or reconciliation.",
            ...ref("TradeSettlementReceipt"),
          },
          ...errors([400, 403, 404, 405, 409, 415, 500, 503]),
        },
      },
    },
    "/api/v1/trade/orders": {
      get: {
        operationId: "listTradeOrders",
        parameters: query(tradeOrderListQuerySchema),
        responses: {
          200: {
            description: "Order summaries with stored line totals, by orderId ascending.",
            ...ref("TradeOrderPage"),
          },
          ...errors([400, 403, 404, 405, 500, 503]),
        },
      },
      post: {
        operationId: "createTradeOrder",
        requestBody: { required: true, ...ref("TradeOrderSave") },
        responses: {
          201: {
            description: "Immutable purchase/sales order; identical retries return it.",
            ...ref("TradeOrder"),
          },
          ...errors([400, 403, 405, 409, 415, 500, 503]),
        },
      },
    },
    "/api/v1/trade/orders/preview": {
      post: {
        operationId: "previewTradeOrder",
        requestBody: { required: true, ...ref("TradeOrderCommand") },
        responses: {
          200: {
            description:
              "Read-only per-line and total amounts the same command would store; reserves no orderId.",
            ...ref("TradeOrderPreview"),
          },
          ...errors([400, 403, 404, 405, 409, 415, 500, 503]),
        },
      },
    },
    "/api/v1/trade/orders/{orderId}": {
      get: {
        operationId: "getTradeOrder",
        parameters: [pathParam("orderId", companyCodeSchema), ...query(tradeCompanyQuerySchema)],
        responses: {
          200: { description: "Stored order with per-line net amounts.", ...ref("TradeOrder") },
          ...errors([400, 403, 404, 405, 500, 503]),
        },
      },
    },
    "/api/v1/trade/orders/{orderId}/invoicing": {
      get: {
        operationId: "getTradeOrderInvoicing",
        parameters: [pathParam("orderId", companyCodeSchema), ...query(tradeCompanyQuerySchema)],
        responses: {
          200: {
            description: "Order with invoiced quantity per line",
            ...ref("TradeOrderInvoicing"),
          },
          ...errors([400, 403, 404, 405, 500, 503]),
        },
      },
    },
    "/api/v1/trade/invoices/preview": {
      post: {
        operationId: "previewTradeInvoice",
        requestBody: { required: true, ...ref("TradeInvoiceCommand") },
        responses: {
          200: {
            description:
              "Read-only calculation, order matching and TRADE journal plan with fingerprint.",
            ...ref("TradeInvoicePreview"),
          },
          ...errors([400, 403, 404, 405, 409, 415, 500, 503]),
        },
      },
    },
    "/api/v1/trade/invoices": {
      get: {
        operationId: "listTradeInvoices",
        parameters: query(tradeInvoiceListQuerySchema),
        responses: {
          200: { description: "Posted trade invoices, newest first.", ...ref("TradeInvoicePage") },
          ...errors([400, 403, 404, 405, 500, 503]),
        },
      },
      post: {
        operationId: "confirmTradeInvoice",
        requestBody: { required: true, ...ref("TradeInvoiceConfirm") },
        responses: {
          201: {
            description: "Atomic document, GL, open item, receipt and audit; idempotent by key.",
            ...ref("TradeInvoiceReceipt"),
          },
          ...errors([400, 403, 404, 405, 409, 415, 500, 503]),
        },
      },
    },
    "/api/v1/trade/invoices/{documentId}": {
      get: {
        operationId: "getTradeInvoice",
        parameters: [pathParam("documentId", id), ...query(tradeCompanyQuerySchema)],
        responses: {
          200: {
            description: "Posted invoice with calculation, matches, receipt and open item.",
            ...ref("TradeInvoiceDetail"),
          },
          ...errors([400, 403, 404, 405, 500, 503]),
        },
      },
    },
    "/api/v1/trade/open-items": {
      get: {
        operationId: "listOpenItems",
        parameters: query(openItemFilterSchema),
        responses: {
          200: { description: "AP/AR open items by due date.", ...ref("OpenItemPage") },
          ...errors([400, 403, 404, 405, 500, 503]),
        },
      },
    },
  },
  schemas: {
    TradeActionCommand: z.toJSONSchema(tradeActionCommandSchema),
    TradeActionConfirm: z.toJSONSchema(tradeActionConfirmSchema),
    TradeActionPreview: z.toJSONSchema(tradeActionPreviewSchema),
    TradeActionReceipt: z.toJSONSchema(tradeActionReceiptSchema),
    TradeActionList: z.toJSONSchema(tradeActionListSchema),
    TradeSettlementCommand: z.toJSONSchema(tradeSettlementCommandSchema),
    TradeSettlementConfirm: z.toJSONSchema(tradeSettlementConfirmSchema),
    TradeSettlementPreview: z.toJSONSchema(tradeSettlementPreviewSchema),
    TradeSettlementReceipt: z.toJSONSchema(tradeSettlementReceiptSchema),
    TradeOrderCommand: z.toJSONSchema(tradeOrderCommandSchema),
    TradeOrderSave: z.toJSONSchema(tradeOrderSaveSchema),
    TradeOrder: z.toJSONSchema(tradeOrderSchema),
    TradeOrderPreview: z.toJSONSchema(tradeOrderPreviewSchema),
    TradeOrderPage: z.toJSONSchema(tradeOrderPageSchema),
    TradeOrderInvoicing: z.toJSONSchema(tradeOrderInvoicingSchema),
    TradeInvoiceCommand: z.toJSONSchema(tradeInvoiceCommandSchema),
    TradeInvoiceConfirm: z.toJSONSchema(tradeInvoiceConfirmSchema),
    TradeInvoicePreview: z.toJSONSchema(tradeInvoicePreviewSchema),
    TradeInvoiceReceipt: z.toJSONSchema(tradeInvoiceReceiptSchema),
    TradeInvoiceDetail: z.toJSONSchema(tradeInvoiceDetailSchema),
    TradeInvoicePage: z.toJSONSchema(tradeInvoicePageSchema),
    OpenItemPage: z.toJSONSchema(openItemPageSchema),
  },
};
