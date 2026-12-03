import { z } from "zod";
import { companyCodeSchema } from "./master-data.ts";
import { tradeContractParts, tradeOrderSchema } from "./trade-documents.ts";

const { day, currency, rounding, minor, fingerprint, limit, lines, orderLineInput } =
  tradeContractParts;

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
/** AI-10 (D870): the save request; `aiFilled` is split off before the command is hashed. */
export const tradeQuoteSaveSchema = z.strictObject({
  ...tradeQuoteCommandSchema.shape,
  aiFilled: z.boolean().optional(),
});
export const tradeQuoteSchema = z.strictObject({
  ...quoteHeader,
  ...recorded,
  commandHash: fingerprint,
  lines: tradeOrderSchema.shape.lines,
  aiFilled: z.boolean(),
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
        aiFilled: z.boolean(),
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
