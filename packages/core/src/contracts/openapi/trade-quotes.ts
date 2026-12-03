import { z } from "zod";
import { companyCodeSchema } from "../master-data.ts";
import { tradeCompanyQuerySchema } from "../trade-documents.ts";
import {
  tradeBusinessDaySchema,
  tradeQuoteCommandSchema,
  tradeQuoteSaveSchema,
  tradeQuoteConvertBodySchema,
  tradeQuoteListQuerySchema,
  tradeQuotePageSchema,
  tradeQuoteSchema,
} from "../trade-quotes.ts";
import { tradeOpenApiParts } from "./trade-parts.ts";

const { ref, errors, query, pathParam } = tradeOpenApiParts;
const quoteParameters = [pathParam("quoteId", companyCodeSchema)];
export const tradeQuotesOpenApi = {
  paths: {
    "/api/v1/trade/business-day": {
      get: {
        operationId: "getTradeBusinessDay",
        responses: {
          200: {
            description:
              "The server's business day (UTC date). Quotes expire after it passes validUntil, and new quote and conversion forms default to it.",
            ...ref("TradeBusinessDay"),
          },
          ...errors([403, 405, 500, 503]),
        },
      },
    },
    "/api/v1/trade/quotes": {
      get: {
        operationId: "listTradeQuotes",
        parameters: query(tradeQuoteListQuerySchema),
        responses: {
          200: {
            description: "Sales quote summaries with stored line totals, by quoteId ascending.",
            ...ref("TradeQuotePage"),
          },
          ...errors([400, 403, 404, 405, 500, 503]),
        },
      },
      post: {
        operationId: "createTradeQuote",
        requestBody: { required: true, ...ref("TradeQuoteSave") },
        responses: {
          201: {
            description: "Immutable sales quote; identical retries return it.",
            ...ref("TradeQuote"),
          },
          ...errors([400, 403, 404, 405, 409, 415, 500, 503]),
        },
      },
    },
    "/api/v1/trade/quotes/preview": {
      post: {
        operationId: "previewTradeQuote",
        requestBody: { required: true, ...ref("TradeQuoteCommand") },
        responses: {
          200: {
            description: "Read-only amounts the quote would store; reserves no quoteId.",
            ...ref("TradeOrderPreview"),
          },
          ...errors([400, 403, 404, 405, 409, 415, 500, 503]),
        },
      },
    },
    "/api/v1/trade/quotes/{quoteId}": {
      get: {
        operationId: "getTradeQuote",
        parameters: [...quoteParameters, ...query(tradeCompanyQuerySchema)],
        responses: {
          200: { description: "Stored quote and its order, if converted.", ...ref("TradeQuote") },
          ...errors([400, 403, 404, 405, 500, 503]),
        },
      },
    },
    "/api/v1/trade/quotes/{quoteId}/convert": {
      post: {
        operationId: "convertTradeQuote",
        parameters: quoteParameters,
        requestBody: { required: true, ...ref("TradeQuoteConvert") },
        responses: {
          201: {
            description:
              "The sales order, priced on its order date; a quote converts once and an identical retry returns the same order. An open quote whose validUntil is before the server's business day (UTC date) is refused with 409 expired on quoteId.",
            ...ref("TradeOrder"),
          },
          ...errors([400, 403, 404, 405, 409, 415, 500, 503]),
        },
      },
    },
  },
  schemas: {
    TradeQuoteCommand: z.toJSONSchema(tradeQuoteCommandSchema),
    TradeQuoteSave: z.toJSONSchema(tradeQuoteSaveSchema),
    TradeQuote: z.toJSONSchema(tradeQuoteSchema),
    TradeQuotePage: z.toJSONSchema(tradeQuotePageSchema),
    TradeQuoteConvert: z.toJSONSchema(tradeQuoteConvertBodySchema),
    TradeBusinessDay: z.toJSONSchema(tradeBusinessDaySchema),
  },
};
