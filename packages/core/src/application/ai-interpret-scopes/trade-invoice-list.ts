import { businessDay, minorDecimal, type TradeSide } from "@erp/core/domain";
import type { MasterDataRepository } from "../master-data.ts";
import { required } from "../trade-item-detail.ts";
import {
  checkedListFilters,
  type TradeInvoiceListFilter,
  type TradeInvoiceListSummaryRow,
} from "../trade-documents.ts";
import type { AiInterpretRequest, InterpretClock } from "./index.ts";
import { currencyScale } from "./trade-amounts.ts";

/** AI-18 (D1021): distinct currencies over both sides, the accounting one included (as `ageing`). */
export const TRADE_INVOICE_LIST_MAX_CURRENCIES = 10;

const amountNames = {
  gross: "grossMinor",
  cancelledGross: "cancelledGrossMinor",
  remaining: "remainingMinor",
  notDue: "notDueMinor",
  overdue1_30: "overdue1_30Minor",
  overdue31_60: "overdue31_60Minor",
  overdue61_90: "overdue61_90Minor",
  overdue91Plus: "overdue91PlusMinor",
} as const;
type AmountKey = keyof typeof amountNames;

export type TradeInvoiceListGroup = { readonly side: TradeSide; readonly currency: string } & {
  readonly invoiceCount: number;
  readonly aiFilledCount: number;
  readonly openCount: number;
  readonly settledCount: number;
  readonly cancelledCount: number;
} & Readonly<Record<AmountKey, string>>;

/**
 * AI-18 `tradeInvoiceList` (AI epic §2.1, D1021): the only keys sent for this scope besides
 * `scope`, `teaching` and `language`. Aggregates of the invoice list under its applied filters,
 * grouped by side × currency; never a document number, id, party, product or per-invoice amount
 * list. A group of one invoice carries that invoice's amounts as they are (D1021). Amounts are
 * decimal strings in the group's currency, never added across currencies.
 */
export interface TradeInvoiceListContext {
  readonly scope: "tradeInvoiceList";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly businessDay: string;
  readonly filter: {
    readonly side: TradeSide | null;
    readonly from: string | null;
    readonly to: string | null;
    readonly partyFiltered: boolean;
  };
  readonly invoiceCount: number;
  /** AP before AR; the accounting currency first within a side, then by code. */
  readonly groups: readonly TradeInvoiceListGroup[];
}

function listFilter({ scope }: AiInterpretRequest): TradeInvoiceListFilter {
  if (scope.kind !== "tradeInvoiceList") throw new TypeError("tradeInvoiceList scope expected");
  const { party, side, from, to } = scope;
  return { party, side, from, to };
}

export function acceptsTradeInvoiceList(input: AiInterpretRequest): boolean {
  if (input.scope.kind !== "tradeInvoiceList") return false;
  try {
    checkedListFilters(listFilter(input));
    return true;
  } catch {
    return false;
  }
}

/** AP before AR; within a side the accounting currency first, then the others by code. */
export function sortedGroups<T extends { side: TradeSide; currency: string }>(
  rows: readonly T[],
  accounting: string,
): T[] {
  const rank = (row: T) => `${row.side}|${row.currency === accounting ? "" : row.currency}`;
  return [...rows].sort((a, b) => (rank(a) < rank(b) ? -1 : rank(a) > rank(b) ? 1 : 0));
}

function formattedGroup(row: TradeInvoiceListSummaryRow, scale: number): TradeInvoiceListGroup {
  const amounts = Object.fromEntries(
    Object.entries(amountNames).map(([name, key]) => [name, minorDecimal(row[key], scale)]),
  ) as Record<AmountKey, string>;
  return {
    side: row.side,
    currency: row.currency,
    invoiceCount: row.invoiceCount,
    aiFilledCount: row.aiFilledCount,
    openCount: row.openCount,
    settledCount: row.settledCount,
    cancelledCount: row.cancelledCount,
    ...amounts,
  };
}

/** Each distinct foreign currency once (AP and AR share it); the accounting one is never read. */
export async function currencyScales(
  repo: MasterDataRepository,
  company: { readonly code: string; readonly currency: string; readonly scale: number },
  currencies: ReadonlySet<string>,
): Promise<ReadonlyMap<string, number>> {
  const scales = new Map<string, number>();
  for (const currency of currencies)
    scales.set(currency, await currencyScale(repo, company, currency));
  return scales;
}

/**
 * Reads the clock once, the company once, the list's one summary statement once, then each
 * distinct foreign currency once. Over 10 currencies it stops before any currency read: the groups
 * are then formatted at the accounting scale only so the registry can count them and answer
 * `scope_too_large`; they are never sent. An unknown party is an empty list, as on the page.
 */
export async function readTradeInvoiceListContext(
  repo: MasterDataRepository,
  input: AiInterpretRequest,
  clock?: InterpretClock,
): Promise<TradeInvoiceListContext> {
  const filter = listFilter(input);
  if (!clock) throw new TypeError("tradeInvoiceList needs the interpretation clock");
  const day = businessDay(clock.now());
  const company = required(await repo.company(input.company));
  const rows = await repo.tradeInvoiceListSummary(company.code, filter, day);
  const currencies = new Set(rows.map((row) => row.currency));
  const tooMany = currencies.size > TRADE_INVOICE_LIST_MAX_CURRENCIES;
  const scales = tooMany
    ? new Map<string, number>()
    : await currencyScales(repo, company, currencies);
  return {
    scope: "tradeInvoiceList",
    teaching: input.teaching,
    language: input.language,
    businessDay: day,
    filter: {
      side: filter.side ?? null,
      from: filter.from ?? null,
      to: filter.to ?? null,
      partyFiltered: filter.party !== undefined,
    },
    invoiceCount: rows.reduce((total, row) => total + row.invoiceCount, 0),
    groups: sortedGroups(rows, company.currency).map((row) =>
      formattedGroup(row, scales.get(row.currency) ?? company.scale),
    ),
  };
}

/** Distinct currencies over both sides: what the §2.1 row limit counts for this scope. */
export function tradeInvoiceListRows(context: { scope: string }): number {
  if (context.scope !== "tradeInvoiceList") return 0;
  const { groups } = context as TradeInvoiceListContext;
  return new Set(groups.map((group) => group.currency)).size;
}

/** What the model is told about this scope; ai-interpret.ts adds the shared rules. */
export const tradeInvoiceListInstructions = [
  "Interpret the invoice list under its current filter for an accounting student, in plain text",
  "only. Lead with `invoiceCount` and each group's `gross` (all invoices, cancelled ones",
  "included), then the open `remaining` and how it splits into `notDue` and the overdue buckets",
  "dated by `businessDay`: name the largest overdue bucket and whether `overdue91Plus` is above 0.",
  "When `cancelledCount` is above 0 say how many invoices were cancelled. Groups are by `side`",
  "(AP payable, AR receivable) and `currency`; speak of each currency on its own and never add",
  "amounts across currencies. `remaining` is the current open balance, not an ageing report as",
  "of a cutoff. When `filter.partyFiltered` is true say the list is filtered by a party without",
  "guessing which. Document numbers and parties are not sent; do not guess them.",
].join(" ");

/** AI-18 (D1021): the registry entry; over 10 currencies is `scope_too_large`, never cut. */
export const tradeInvoiceListScope = {
  accepts: acceptsTradeInvoiceList,
  read: readTradeInvoiceListContext,
  rows: tradeInvoiceListRows,
  maxRows: TRADE_INVOICE_LIST_MAX_CURRENCIES,
};
