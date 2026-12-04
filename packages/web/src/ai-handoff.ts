import type { JournalDraftDto } from "@erp/core/contracts/journals";
import type {
  TradeInvoiceCommandDto,
  TradeSettlementCommandDto,
  tradeOrderCommandSchema,
} from "@erp/core/contracts/trade-documents";
import type { TradeQuoteCommandDto } from "@erp/core/contracts/trade-quotes";

/**
 * AI-02 / AI-03 / AI-07 (D835, D851, D853, D865): one in-memory hand-off from the command bar to a target page.
 * Taken once and then cleared; never written to localStorage, sessionStorage or the address, so a
 * reload drops it. An order or quote arrives without its number (D865 ②): the user fills it in.
 * AI-11 (D881): a stock count arrives as its date and counted lines only; the page adds the rest.
 * AI-13 (D906): a settlement arrives without its payment id; the page draws a new one.
 */
export type AiHandoff =
  | { company: string; page: "journals"; draft: JournalDraftDto }
  | { company: string; page: "tradeInvoices"; command: TradeInvoiceCommandDto }
  | { company: string; page: "tradeOrders"; command: Omit<TradeOrderCommandDto, "orderId"> }
  | { company: string; page: "tradeQuotes"; command: Omit<TradeQuoteCommandDto, "quoteId"> }
  | {
      company: string;
      page: "tradeSettlements";
      command: Omit<TradeSettlementCommandDto, "paymentId">;
    }
  | {
      company: string;
      page: "inventoryCounts";
      countDate: string;
      lines: { product: string; countedQuantity: string }[];
    };
export type AiHandoffPage = AiHandoff["page"];
export type AiHandoffFor<P extends AiHandoffPage> = Extract<AiHandoff, { page: P }>;

type TradeOrderCommandDto = ReturnType<typeof tradeOrderCommandSchema.parse>;

let pending: AiHandoff | null = null;
const listeners = new Set<() => void>();

export function offerAiHandoff(value: AiHandoff) {
  pending = value;
  for (const listener of [...listeners]) listener();
}

const isFor = <P extends AiHandoffPage>(value: AiHandoff, page: P): value is AiHandoffFor<P> =>
  value.page === page;

/** Returns and clears the pending hand-off for `page` when `accept` takes it; otherwise null. */
export function takeAiHandoff<P extends AiHandoffPage>(
  page: P,
  accept: (value: AiHandoffFor<P>) => boolean,
): AiHandoffFor<P> | null {
  const value = pending;
  if (!value || !isFor(value, page) || !accept(value)) return null;
  pending = null;
  return value;
}

/** True while a hand-off for `page` waits to be taken. */
export const hasAiHandoff = (page: AiHandoffPage) => pending?.page === page;

/** Calls `listener` on every later offer; returns the unsubscribe function. */
export function watchAiHandoff(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
