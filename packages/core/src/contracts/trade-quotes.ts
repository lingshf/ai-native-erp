import { z } from "zod";
import { companyCodeSchema } from "./master-data.ts";
import {
  tradeCompanyQuerySchema,
  tradeContractParts,
  tradeOpenApiParts,
  tradeOrderSchema,
} from "./trade-documents.ts";

const { day, currency, rounding, minor, fingerprint, limit, lines, orderLineInput } =
  tradeContractParts;
const { ref, errors, query, pathParam } = tradeOpenApiParts;

// QUO-01: a sales quote is an AR order's terms plus a validity window; no side field.
const quoteHeader = {
  quoteId: companyCodeSchema,
  party: companyCodeSchema,
  currency,
  quoteDate: day,
  validUntil: day,
  priceIncludesTax: z.boolean(),
  rounding,
};
const recorded = {
  recordedAt: z.iso.datetime({ precision: 3 }),
  /** The order the quote was converted to; null while it is open. */
  orderId: companyCodeSchema.nullable(),
  /** Derived on read: expired once the server's business day (UTC date) passes validUntil. */
  status: z.enum(["open", "expired", "converted"]),
};
export const tradeQuoteCommandSchema = z.strictObject({
  company: companyCodeSchema,
  ...quoteHeader,
  lines: lines(z.strictObject(orderLineInput)),
});
export const tradeQuoteSchema = z.strictObject({
  ...quoteHeader,
  ...recorded,
  commandHash: fingerprint,
  lines: tradeOrderSchema.shape.lines,
});
/** The quote number is the path's; the quote must not be expired and the order date must lie within its validity. */
export const tradeQuoteConvertBodySchema = z.strictObject({
  company: companyCodeSchema,
  orderId: companyCodeSchema,
  orderDate: day,
});
export const tradeQuoteListQuerySchema = z.strictObject({
  company: companyCodeSchema,
  limit,
  cursor: companyCodeSchema.optional(),
});
export const tradeQuotePageSchema = z.strictObject({
  items: z
    .array(
      z.strictObject({
        ...quoteHeader,
        ...recorded,
        lineCount: z.number().int().min(1).max(100),
        net: minor,
        tax: minor,
        gross: minor,
      }),
    )
    .max(500),
  nextCursor: companyCodeSchema.nullable(),
});
/** D659: the server's business day (UTC date); quote expiry uses it and forms default to it. */
export const tradeBusinessDaySchema = z.strictObject({ businessDay: day });
export type TradeQuoteCommandDto = z.infer<typeof tradeQuoteCommandSchema>;
export type TradeQuoteDto = z.infer<typeof tradeQuoteSchema>;
export type TradeQuotePageDto = z.infer<typeof tradeQuotePageSchema>;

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
        requestBody: { required: true, ...ref("TradeQuoteCommand") },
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
    TradeQuote: z.toJSONSchema(tradeQuoteSchema),
    TradeQuotePage: z.toJSONSchema(tradeQuotePageSchema),
    TradeQuoteConvert: z.toJSONSchema(tradeQuoteConvertBodySchema),
    TradeBusinessDay: z.toJSONSchema(tradeBusinessDaySchema),
  },
};
