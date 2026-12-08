import { businessDay, minorDecimal } from "@erp/core/domain";
import type { MasterDataRepository } from "../master-data.ts";
import { required } from "../trade-item-detail.ts";
import type { TradeQuoteListSummaryRow } from "../trade-quote-list-summary.ts";
import type { AiInterpretRequest, InterpretClock } from "./index.ts";
import { currencyScales } from "./trade-invoice-list.ts";

/** AI-20 (D1032): distinct currencies, the accounting one included and given no reserved place. */
export const TRADE_QUOTE_LIST_MAX_CURRENCIES = 10;

const amountNames = {
  net: "netMinor",
  tax: "taxMinor",
  gross: "grossMinor",
  openGross: "openGrossMinor",
  expiredGross: "expiredGrossMinor",
  convertedGross: "convertedGrossMinor",
} as const;
type AmountKey = keyof typeof amountNames;

export type TradeQuoteListGroup = { readonly currency: string } & {
  readonly quoteCount: number;
  readonly aiFilledCount: number;
  readonly lineCount: number;
  readonly openCount: number;
  readonly expiredCount: number;
  readonly convertedCount: number;
} & Readonly<Record<AmountKey, string>>;

/**
 * AI-20 `tradeQuoteList` (AI epic §2.1, D1032): the only keys sent for this scope besides
 * `scope`, `teaching` and `language`. Aggregates of ALL the company's quotes (the list has no
 * filter, and paging only limits the table), grouped by currency; quotes are sales only, so there
 * is no side. Never a quote or order number, customer, date, product, line or per-quote amount
 * list. A group of one quote carries that quote's amounts as they are. Amounts are decimal strings
 * in the group's currency, never added across currencies.
 */
export interface TradeQuoteListContext {
  readonly scope: "tradeQuoteList";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  /** The day the statuses are worked out on, by the list endpoint's own rule. */
  readonly businessDay: string;
  readonly quoteCount: number;
  /** The accounting currency first, then the others by code. */
  readonly groups: readonly TradeQuoteListGroup[];
}

export function acceptsTradeQuoteList(input: AiInterpretRequest): boolean {
  return input.scope.kind === "tradeQuoteList";
}

/** The accounting currency first, then the others by code. */
function byCurrency<T extends { currency: string }>(rows: readonly T[], accounting: string): T[] {
  const rank = (row: T) => (row.currency === accounting ? "" : row.currency);
  return [...rows].sort((a, b) => (rank(a) < rank(b) ? -1 : rank(a) > rank(b) ? 1 : 0));
}

function formattedGroup(row: TradeQuoteListSummaryRow, scale: number): TradeQuoteListGroup {
  const amounts = Object.fromEntries(
    Object.entries(amountNames).map(([name, key]) => [name, minorDecimal(row[key], scale)]),
  ) as Record<AmountKey, string>;
  return {
    currency: row.currency,
    quoteCount: row.quoteCount,
    aiFilledCount: row.aiFilledCount,
    lineCount: row.lineCount,
    openCount: row.openCount,
    expiredCount: row.expiredCount,
    convertedCount: row.convertedCount,
    ...amounts,
  };
}

/**
 * Reads the clock once (the one business day both dates the statuses and is sent), the company
 * once, the one summary statement once, then each distinct foreign currency once. Over 10
 * currencies it stops before any currency read: the groups are then formatted at the accounting
 * scale only so the registry can count them and answer `scope_too_large`; they are never sent.
 */
export async function readTradeQuoteListContext(
  repo: MasterDataRepository,
  input: AiInterpretRequest,
  clock?: InterpretClock,
): Promise<TradeQuoteListContext> {
  if (input.scope.kind !== "tradeQuoteList") throw new TypeError("tradeQuoteList scope expected");
  if (!clock) throw new TypeError("tradeQuoteList needs the interpretation clock");
  const day = businessDay(clock.now());
  const company = required(await repo.company(input.company));
  const rows = await repo.tradeQuoteListSummary(company.code, day);
  const currencies = new Set(rows.map((row) => row.currency));
  const tooMany = currencies.size > TRADE_QUOTE_LIST_MAX_CURRENCIES;
  const scales = tooMany
    ? new Map<string, number>()
    : await currencyScales(repo, company, currencies);
  return {
    scope: "tradeQuoteList",
    teaching: input.teaching,
    language: input.language,
    businessDay: day,
    quoteCount: rows.reduce((total, row) => total + row.quoteCount, 0),
    groups: byCurrency(rows, company.currency).map((row) =>
      formattedGroup(row, scales.get(row.currency) ?? company.scale),
    ),
  };
}

/** Distinct currencies: what the §2.1 row limit counts for this scope. */
export function tradeQuoteListRows(context: { scope: string }): number {
  if (context.scope !== "tradeQuoteList") return 0;
  return (context as TradeQuoteListContext).groups.length;
}

/** What the model is told about this scope; ai-interpret.ts adds the shared rules. */
export const tradeQuoteListInstructions = [
  "Interpret the company's whole quote list for an accounting student, in plain text only. Lead",
  "with `quoteCount` and each group's `gross`, then the statuses on `businessDay`: how many quotes",
  "and how much `gross` are open (`openCount`, `openGross`, still able to become orders), expired",
  "(`expiredCount`, `expiredGross`) and converted to sales orders (`convertedCount`,",
  "`convertedGross`). Groups are by `currency`; speak of each currency on its own and never add",
  "amounts across currencies. Quotes and orders are not posted: a receivable arises only when",
  "invoiced. Quote numbers, order numbers and customers are not sent; do not guess them.",
].join(" ");

/** AI-20 (D1032): the registry entry; over 10 currencies is `scope_too_large`, never cut. */
export const tradeQuoteListScope = {
  accepts: acceptsTradeQuoteList,
  read: readTradeQuoteListContext,
  rows: tradeQuoteListRows,
  maxRows: TRADE_QUOTE_LIST_MAX_CURRENCIES,
};
