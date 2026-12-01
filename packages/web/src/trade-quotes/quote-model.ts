import type { TradeQuoteDto, TradeQuotePageDto } from "@erp/core/contracts/trade-quotes";
import type { TradeOrderKey } from "../ui/trade-order-labels.ts";
import type { TradeQuoteKey } from "../ui/trade-quote-labels.ts";

/** The quote page's translator; it also reads every order key, so order components accept it. */
export type QT = (
  key: TradeQuoteKey | TradeOrderKey,
  params?: Readonly<Record<string, string | number>>,
) => string;
export type Quote = TradeQuoteDto;
export type QuoteRow = TradeQuotePageDto["items"][number];
export type Money = (value: number, currency?: string) => string;

export const quoteStatusTone = { open: "success", expired: "warning", converted: "info" } as const;

export const quoteListKey = (company: string) => ["trade-quotes", company] as const;

export const orderLink = (company: string, orderId: string) =>
  `#/trade-orders?${new URLSearchParams({ company, order: orderId })}`;
