import {
  businessDay,
  checkedCode,
  daysToExpiry,
  formatMinor,
  type TradeQuoteStatus,
  type TradeOrderLine,
} from "@erp/core/domain";
import type { MasterDataRepository } from "../master-data.ts";
import { required } from "../trade-item-detail.ts";
import { readLabelledQuote } from "../trade-quotes.ts";
import type { AiInterpretRequest, InterpretClock } from "./index.ts";
import { currencyScale } from "./trade-amounts.ts";

export const TRADE_QUOTE_MAX_LINES = 10;

type Amounts = { readonly net: string; readonly tax: string; readonly gross: string };
type Line = Amounts & {
  readonly lineNo: number;
  readonly quantity: string;
  readonly unitPrice: string;
  readonly discountPercent: string;
};
/**
 * AI-17 `tradeQuote` (AI epic §2.1, D1012): the only keys sent for this scope besides `scope`,
 * `teaching` and `language`. One sales quote's dates, status on the business day, pricing basis,
 * totals and its first 10 lines. Never the quote or order number, the party, a product, a tax code,
 * `lineId`, `commandHash` or `recordedAt`. Amounts are decimal strings in `currency`.
 */
export interface TradeQuoteContext {
  readonly scope: "tradeQuote";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly currency: string;
  readonly quoteDate: string;
  readonly validUntil: string;
  readonly businessDay: string;
  readonly status: TradeQuoteStatus;
  /** `validUntil − businessDay` in days while open (0 on the last day); null otherwise. */
  readonly daysToExpiry: number | null;
  readonly priceIncludesTax: boolean;
  readonly rounding: string;
  readonly aiFilled: boolean;
  readonly totals: Amounts;
  readonly lineCount: number;
  /** By `lineNo`, at most 10. */
  readonly lines: readonly Line[];
  readonly omittedLines: number;
}

export function acceptsTradeQuote({ scope }: AiInterpretRequest): boolean {
  if (scope.kind !== "tradeQuote") return false;
  try {
    checkedCode(scope.quoteId);
    return true;
  } catch {
    return false;
  }
}

/** Minor units as a decimal string at `scale`, exact past 2^53 (100 lines can sum beyond it). */
function exactMinor(value: bigint, scale: number): string {
  const text = value.toString().padStart(scale + 1, "0");
  return scale ? `${text.slice(0, -scale)}.${text.slice(-scale)}` : text;
}

/** The quote's net, tax and gross summed over every line, as the page's `OrderKpis` shows them. */
export function quoteTotals(lines: readonly TradeOrderLine[], scale: number): Amounts {
  const sum = (key: "net" | "tax" | "gross") =>
    exactMinor(
      lines.reduce((total, line) => total + BigInt(line[key]), 0n),
      scale,
    );
  return { net: sum("net"), tax: sum("tax"), gross: sum("gross") };
}

/** The first 10 lines by `lineNo` without their id, product or tax code, and how many are left. */
export function lineSummary(lines: readonly TradeOrderLine[], scale: number) {
  const listed = [...lines]
    .sort((a, b) => a.lineNo - b.lineNo)
    .slice(0, TRADE_QUOTE_MAX_LINES)
    .map(
      (line): Line => ({
        lineNo: line.lineNo,
        quantity: line.quantity,
        unitPrice: line.unitPrice,
        discountPercent: line.discountPercent,
        net: formatMinor(line.net, scale),
        tax: formatMinor(line.tax, scale),
        gross: formatMinor(line.gross, scale),
      }),
    );
  return { lineCount: lines.length, lines: listed, omittedLines: lines.length - listed.length };
}

/**
 * An unknown quote or one of another company is the read endpoint's NOT_FOUND. Reads the clock
 * once: the business day dates `status` and `daysToExpiry` alike (D1012). Reads the quote with
 * its AI label through `readLabelledQuote`, and the company (and a foreign currency) for the scale.
 */
export async function readTradeQuoteContext(
  repo: MasterDataRepository,
  input: AiInterpretRequest,
  clock?: InterpretClock,
): Promise<TradeQuoteContext> {
  if (input.scope.kind !== "tradeQuote") throw new TypeError("tradeQuote scope expected");
  if (!clock) throw new TypeError("tradeQuote needs the interpretation clock");
  const day = businessDay(clock.now());
  const quote = await readLabelledQuote(repo, input.company, input.scope.quoteId, day);
  const company = required(await repo.company(input.company));
  const scale = await currencyScale(repo, company, quote.currency);
  return {
    scope: "tradeQuote",
    teaching: input.teaching,
    language: input.language,
    currency: quote.currency,
    quoteDate: quote.quoteDate,
    validUntil: quote.validUntil,
    businessDay: day,
    status: quote.status,
    daysToExpiry: daysToExpiry(quote.validUntil, day, quote.status),
    priceIncludesTax: quote.priceIncludesTax,
    rounding: quote.rounding,
    aiFilled: quote.aiFilled,
    totals: quoteTotals(quote.lines, scale),
    ...lineSummary(quote.lines, scale),
  };
}

/** What the model is told about this scope; ai-interpret.ts adds the shared rules. */
export const tradeQuoteInstructions = [
  "Interpret one sales quote for an accounting student, in plain text only. Lead with the gross",
  "total in `totals` and the `status` on `businessDay`: `open` means valid until `validUntil` with",
  "`daysToExpiry` days left (0 means it expires today); `expired` means it can no longer be",
  "converted and a new quote is needed; `converted` means it became a sales order. Then give the",
  "amounts of the first lines in `lines`. When `omittedLines` is above 0 say that many lines are",
  "shown only in the page's table. `priceIncludesTax` tells whether unit prices include tax. A",
  "quote posts nothing and reserves no stock. Do not guess the customer, products or document",
  "numbers; they are not sent. Amounts are decimal strings in `currency`.",
].join(" ");

/** AI-17 (D1012): the registry entry; one quote, cut internally to 10 lines. */
export const tradeQuoteScope = {
  accepts: acceptsTradeQuote,
  read: readTradeQuoteContext,
  rows: () => 1,
  maxRows: 1,
};
