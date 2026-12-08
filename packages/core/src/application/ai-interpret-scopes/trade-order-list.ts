import { minorDecimal, type TradeSide } from "@erp/core/domain";
import type { MasterDataRepository } from "../master-data.ts";
import { required } from "../trade-item-detail.ts";
import {
  checkedOrderListFilters,
  type TradeOrderListFilter,
  type TradeOrderListSummaryRow,
} from "../trade-documents.ts";
import type { AiInterpretRequest } from "./index.ts";
import { currencyScales, sortedGroups } from "./trade-invoice-list.ts";

/** AI-19 (D1026): distinct currencies over both sides, the accounting one included (as AI-18). */
export const TRADE_ORDER_LIST_MAX_CURRENCIES = 10;

const amountNames = {
  net: "netMinor",
  tax: "taxMinor",
  gross: "grossMinor",
  noneGross: "noneGrossMinor",
  partialGross: "partialGrossMinor",
  fullGross: "fullGrossMinor",
} as const;
type AmountKey = keyof typeof amountNames;

export type TradeOrderListGroup = { readonly side: TradeSide; readonly currency: string } & {
  readonly orderCount: number;
  readonly aiFilledCount: number;
  readonly lineCount: number;
  readonly noneCount: number;
  readonly partialCount: number;
  readonly fullCount: number;
} & Readonly<Record<AmountKey, string>>;

/**
 * AI-19 `tradeOrderList` (AI epic §2.1, D1026): the only keys sent for this scope besides
 * `scope`, `teaching` and `language`. Aggregates of the order list under its applied filters,
 * grouped by side × currency; never an order number, party, product, line or per-order amount
 * list. A group of one order carries that order's amounts as they are. Amounts are decimal strings
 * in the group's currency, never added across currencies. The invoicing status is stored, so no
 * business day is needed and the clock is never read.
 */
export interface TradeOrderListContext {
  readonly scope: "tradeOrderList";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly filter: {
    readonly side: TradeSide | null;
    readonly from: string | null;
    readonly to: string | null;
    readonly invoicing: "none" | "partial" | "full" | null;
    readonly partyFiltered: boolean;
  };
  readonly orderCount: number;
  /** AP before AR; the accounting currency first within a side, then by code. */
  readonly groups: readonly TradeOrderListGroup[];
}

function listFilter({ scope }: AiInterpretRequest): TradeOrderListFilter {
  if (scope.kind !== "tradeOrderList") throw new TypeError("tradeOrderList scope expected");
  const { party, side, from, to, invoicing } = scope;
  return { party, side, from, to, invoicing };
}

export function acceptsTradeOrderList(input: AiInterpretRequest): boolean {
  if (input.scope.kind !== "tradeOrderList") return false;
  try {
    checkedOrderListFilters(listFilter(input));
    return true;
  } catch {
    return false;
  }
}

function formattedGroup(row: TradeOrderListSummaryRow, scale: number): TradeOrderListGroup {
  const amounts = Object.fromEntries(
    Object.entries(amountNames).map(([name, key]) => [name, minorDecimal(row[key], scale)]),
  ) as Record<AmountKey, string>;
  return {
    side: row.side,
    currency: row.currency,
    orderCount: row.orderCount,
    aiFilledCount: row.aiFilledCount,
    lineCount: row.lineCount,
    noneCount: row.noneCount,
    partialCount: row.partialCount,
    fullCount: row.fullCount,
    ...amounts,
  };
}

/**
 * Reads the company once, the list's one summary statement once, then each distinct foreign
 * currency once; never the clock. Over 10 currencies it stops before any currency read: the groups
 * are then formatted at the accounting scale only so the registry can count them and answer
 * `scope_too_large`; they are never sent. An unknown party is an empty list, as on the page.
 */
export async function readTradeOrderListContext(
  repo: MasterDataRepository,
  input: AiInterpretRequest,
): Promise<TradeOrderListContext> {
  const filter = listFilter(input);
  const company = required(await repo.company(input.company));
  const rows = await repo.tradeOrderListSummary(company.code, filter);
  const currencies = new Set(rows.map((row) => row.currency));
  const tooMany = currencies.size > TRADE_ORDER_LIST_MAX_CURRENCIES;
  const scales = tooMany
    ? new Map<string, number>()
    : await currencyScales(repo, company, currencies);
  return {
    scope: "tradeOrderList",
    teaching: input.teaching,
    language: input.language,
    filter: {
      side: filter.side ?? null,
      from: filter.from ?? null,
      to: filter.to ?? null,
      invoicing: filter.invoicing ?? null,
      partyFiltered: filter.party !== undefined,
    },
    orderCount: rows.reduce((total, row) => total + row.orderCount, 0),
    groups: sortedGroups(rows, company.currency).map((row) =>
      formattedGroup(row, scales.get(row.currency) ?? company.scale),
    ),
  };
}

/** Distinct currencies over both sides: what the §2.1 row limit counts for this scope. */
export function tradeOrderListRows(context: { scope: string }): number {
  if (context.scope !== "tradeOrderList") return 0;
  const { groups } = context as TradeOrderListContext;
  return new Set(groups.map((group) => group.currency)).size;
}

/** What the model is told about this scope; ai-interpret.ts adds the shared rules. */
export const tradeOrderListInstructions = [
  "Interpret the order list under its current filter for an accounting student, in plain text",
  "only. Lead with `orderCount` and each group's `gross`, then the invoicing progress: how many",
  "orders and how much `gross` are not invoiced (`noneCount`, `noneGross`), partly invoiced",
  "(`partialCount`, `partialGross`) and fully invoiced (`fullCount`, `fullGross`), and whether",
  "the not-invoiced and partly invoiced amounts are above 0. Groups are by `side` (AP purchase,",
  "AR sales) and `currency`; speak of each currency on its own and never add amounts across",
  "currencies. Orders are not posted: receivables and payables arise only when invoiced. When",
  "`filter.partyFiltered` is true say the list is filtered by a party without guessing which;",
  "when `filter.invoicing` is set say only that invoicing status is shown. Order numbers and",
  "parties are not sent; do not guess them.",
].join(" ");

/** AI-19 (D1026): the registry entry; over 10 currencies is `scope_too_large`, never cut. */
export const tradeOrderListScope = {
  accepts: acceptsTradeOrderList,
  read: readTradeOrderListContext,
  rows: tradeOrderListRows,
  maxRows: TRADE_ORDER_LIST_MAX_CURRENCIES,
};
