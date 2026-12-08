import { checkedJournalDay } from "./journals.ts";
import {
  checkedKeys,
  checkedOrderCode,
  checkedTradeOrder,
  tradeDocumentError,
  type TradeOrderCommand,
  type TradeOrderLine,
  type TradeOrderLineInput,
} from "./trade-documents.ts";

/** QUO-01: a sales (AR) quote. Its lines and pricing options are exactly an order's. */
export interface TradeQuoteCommand {
  readonly company: string;
  readonly quoteId: string;
  readonly party: string;
  readonly currency: string;
  readonly quoteDate: string;
  readonly validUntil: string;
  readonly priceIncludesTax: boolean;
  readonly rounding: "line" | "document";
  readonly lines: readonly TradeOrderLineInput[];
}
export interface TradeQuote extends Omit<TradeQuoteCommand, "company" | "lines"> {
  readonly commandHash: string;
  readonly recordedAt: string;
  readonly lines: readonly TradeOrderLine[];
  /** The order this quote was converted to; null while it is still open. */
  readonly orderId: string | null;
}
export interface TradeQuoteSummary extends Omit<TradeQuote, "commandHash" | "lines"> {
  readonly lineCount: number;
  readonly net: number;
  readonly tax: number;
  readonly gross: number;
  readonly aiFilled: boolean;
}
export interface TradeQuoteConvertCommand {
  readonly company: string;
  readonly quoteId: string;
  readonly orderId: string;
  readonly orderDate: string;
}
type QuoteTerms = Pick<
  TradeQuoteCommand,
  "party" | "currency" | "priceIncludesTax" | "rounding" | "lines"
>;

const quoteKeys = [
  "company",
  "quoteId",
  "party",
  "currency",
  "quoteDate",
  "validUntil",
  "priceIncludesTax",
  "rounding",
  "lines",
] as const;
const conversionKeys = ["company", "quoteId", "orderId", "orderDate"] as const;

/** The sales order a quote's terms describe; also how a quote reuses order validation and pricing. */
export function quoteOrderCommand(
  company: string,
  quote: QuoteTerms,
  order: Pick<TradeOrderCommand, "orderId" | "orderDate">,
): TradeOrderCommand {
  return {
    company,
    orderId: order.orderId,
    side: "AR",
    party: quote.party,
    currency: quote.currency,
    orderDate: order.orderDate,
    priceIncludesTax: quote.priceIncludesTax,
    rounding: quote.rounding,
    lines: quote.lines.map(orderLineInput),
  };
}

function orderLineInput(line: TradeOrderLineInput): TradeOrderLineInput {
  const { lineId, product, taxCode, quantity, unitPrice, discountPercent, taxableCharge } = line;
  return { lineId, product, taxCode, quantity, unitPrice, discountPercent, taxableCharge };
}

export function checkedTradeQuote(command: TradeQuoteCommand): void {
  checkedKeys(command, quoteKeys, "command");
  checkedOrderCode(command.quoteId, "quoteId");
  checkedJournalDay(command.quoteDate, "quoteDate");
  checkedJournalDay(command.validUntil, "validUntil");
  if (command.validUntil < command.quoteDate) tradeDocumentError("validUntil", "validity");
  // Lines must reach the order check as sent, so extra line keys are still rejected.
  checkedTradeOrder({
    ...quoteOrderCommand(command.company, command, {
      orderId: command.quoteId,
      orderDate: command.quoteDate,
    }),
    lines: command.lines,
  });
}

export function checkedQuoteConversion(command: TradeQuoteConvertCommand): void {
  checkedKeys(command, conversionKeys, "command");
  checkedOrderCode(command.company, "company");
  checkedOrderCode(command.quoteId, "quoteId");
  checkedOrderCode(command.orderId, "orderId");
  checkedJournalDay(command.orderDate, "orderDate");
}

export type TradeQuoteStatus = "open" | "expired" | "converted";
export type WithQuoteStatus<T> = T & { readonly status: TradeQuoteStatus };

/** The business day is the UTC date of the server clock, as for every other recorded time. */
export const businessDay = (now: string) => now.slice(0, 10);

/** Only conversion is stored; an open quote is expired once the business day passes valid-until. */
export function quoteStatus(
  quote: Pick<TradeQuote, "orderId" | "validUntil">,
  day: string,
): TradeQuoteStatus {
  if (quote.orderId !== null) return "converted";
  return day > quote.validUntil ? "expired" : "open";
}

const DAY_MS = 86_400_000;

/**
 * AI-17 (D1012): whole days from `day` to valid-until for an open quote (0 when it expires today);
 * null once expired or converted. `status` must be `quoteStatus` of the same quote and day.
 */
export function daysToExpiry(
  validUntil: string,
  day: string,
  status: TradeQuoteStatus,
): number | null {
  if (status !== "open") return null;
  return (Date.parse(`${validUntil}T00:00:00Z`) - Date.parse(`${day}T00:00:00Z`)) / DAY_MS;
}

/** D654: an expired quote is never converted, whatever order date the request names. */
export function checkedConvertible(quote: Pick<TradeQuote, "orderId" | "validUntil">, day: string) {
  if (quoteStatus(quote, day) === "expired") tradeDocumentError("quoteId", "expired", true);
}

/** The order date must fall within the quote's validity: from its quote date to valid-until. */
export function checkedConversionDate(
  quote: Pick<TradeQuote, "quoteDate" | "validUntil">,
  orderDate: string,
): void {
  if (orderDate < quote.quoteDate) tradeDocumentError("orderDate", "validity");
  if (orderDate > quote.validUntil) tradeDocumentError("orderDate", "expired");
}
