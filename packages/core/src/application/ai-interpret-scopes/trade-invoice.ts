import {
  businessDay,
  checkedJournalId,
  formatMinor,
  overdueDays,
  type OpenItem,
  type PoMatch,
  type TradeActionRecord,
  type TradeDocumentLine,
  type TradeSettlementReceipt,
  type TradeSide,
} from "@erp/core/domain";
import type { MasterDataRepository } from "../master-data.ts";
import { required } from "../trade-item-detail.ts";
import { readInvoiceDetail } from "../trade-invoice-detail.ts";
import type { AiInterpretRequest, InterpretClock } from "./index.ts";
import { currencyScale } from "./trade-amounts.ts";

export const TRADE_INVOICE_MAX_LINES = 10;
export const tradeInvoiceActionKinds = ["advance", "credit", "apply", "cancel", "reverse"] as const;

type ActionKind = (typeof tradeInvoiceActionKinds)[number];
type Amounts = { readonly net: string; readonly tax: string; readonly gross: string };
type Line = Amounts & {
  readonly lineNo: number;
  readonly quantity: string;
  readonly unitPrice: string;
  readonly discountPercent: string;
  readonly ratePercent: string;
};
type ActionTotal = { readonly count: number; readonly gross: string };
/**
 * AI-21 `tradeInvoice` (AI epic §2.1, D1038): the only keys sent for this scope besides `scope`,
 * `teaching` and `language`. One posted invoice as its detail dialog shows it: dates, open-item
 * status and days overdue on the business day, totals, what is left, settlement and adjustment
 * sums counted for this invoice only, and its first 10 lines. Never the document or invoice number,
 * the party, the order number, the exception reason, a product, an account, a tax code, a
 * dimension, any id, `sourceRef` or `postedAt`. Amounts are decimal strings in `currency`.
 */
export interface TradeInvoiceContext {
  readonly scope: "tradeInvoice";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly side: TradeSide;
  readonly currency: string;
  readonly accountingDate: string;
  readonly documentDate: string;
  readonly dueDate: string;
  /** Null without a cash discount (no date or a zero rate). */
  readonly discountDate: string | null;
  readonly discountPercent: string | null;
  readonly businessDay: string;
  readonly status: OpenItem["status"];
  /** Days past `dueDate` while open (0 up to and on it); null otherwise. */
  readonly overdueDays: number | null;
  readonly poMatch: PoMatch;
  readonly fromOrder: boolean;
  readonly aiFilled: boolean;
  readonly totals: Amounts;
  readonly remaining: Amounts;
  readonly settlements: {
    readonly count: number;
    readonly gross: string;
    readonly cash: string;
    readonly discount: string;
  };
  readonly actions: Readonly<Record<ActionKind, ActionTotal>>;
  readonly lineCount: number;
  /** By `lineNo`, at most 10. */
  readonly lines: readonly Line[];
  readonly omittedLines: number;
}

export function acceptsTradeInvoice({ scope }: AiInterpretRequest): boolean {
  if (scope.kind !== "tradeInvoice") return false;
  try {
    checkedJournalId(scope.documentId);
    return true;
  } catch {
    return false;
  }
}

/**
 * What one adjustment moved on open item `itemId`, in minor units. `apply` and `reverse` can touch
 * several items, so they count only this item's change in `remainingGross`, never the whole
 * receipt; `advance`, `credit` and `cancel` are one document each and count the receipt's gross.
 */
export function invoiceActionGross({ receipt }: TradeActionRecord, itemId: string): number {
  if (receipt.kind !== "apply" && receipt.kind !== "reverse") return receipt.gross;
  const change = receipt.changes.find(({ after }) => after.itemId === itemId);
  if (!change?.before) return 0;
  return Math.abs(change.after.remainingGross - change.before.remainingGross);
}

/** Count and amount of each adjustment kind on the invoice; a kind it never had is zero. */
export function invoiceActionTotals(
  actions: readonly TradeActionRecord[],
  itemId: string,
  scale: number,
): Record<ActionKind, ActionTotal> {
  const sums = new Map<string, { count: number; gross: number }>();
  for (const action of actions) {
    const sum = sums.get(action.receipt.kind) ?? { count: 0, gross: 0 };
    sums.set(action.receipt.kind, {
      count: sum.count + 1,
      gross: sum.gross + invoiceActionGross(action, itemId),
    });
  }
  const total = (kind: ActionKind): ActionTotal => {
    const { count, gross } = sums.get(kind) ?? { count: 0, gross: 0 };
    return { count, gross: formatMinor(gross, scale) };
  };
  return Object.fromEntries(tradeInvoiceActionKinds.map((kind) => [kind, total(kind)])) as Record<
    ActionKind,
    ActionTotal
  >;
}

/** The settlements' allocations to open item `itemId` (the page's table): how many and their sums. */
export function invoiceSettlementTotals(
  settlements: readonly TradeSettlementReceipt[],
  itemId: string,
  scale: number,
): TradeInvoiceContext["settlements"] {
  const touching = settlements.filter(({ allocations }) =>
    allocations.some((allocation) => allocation.itemId === itemId),
  );
  const allocations = touching.flatMap(({ allocations }) =>
    allocations.filter((allocation) => allocation.itemId === itemId),
  );
  const sum = (key: "gross" | "cash" | "discount") =>
    formatMinor(
      allocations.reduce((total, allocation) => total + allocation[key], 0),
      scale,
    );
  return {
    count: touching.length,
    gross: sum("gross"),
    cash: sum("cash"),
    discount: sum("discount"),
  };
}

/** The first 10 lines by `lineNo` without their id, product, account or tax code; the rest counted. */
export function invoiceLineSummary(lines: readonly TradeDocumentLine[], scale: number) {
  const listed = [...lines]
    .sort((a, b) => a.lineNo - b.lineNo)
    .slice(0, TRADE_INVOICE_MAX_LINES)
    .map(
      (line): Line => ({
        lineNo: line.lineNo,
        quantity: line.quantity,
        unitPrice: line.unitPrice,
        discountPercent: line.discountPercent,
        ratePercent: line.ratePercent,
        net: formatMinor(line.net, scale),
        tax: formatMinor(line.tax, scale),
        gross: formatMinor(line.gross, scale),
      }),
    );
  return { lineCount: lines.length, lines: listed, omittedLines: lines.length - listed.length };
}

const amounts = (net: number, tax: number, gross: number, scale: number): Amounts => ({
  net: formatMinor(net, scale),
  tax: formatMinor(tax, scale),
  gross: formatMinor(gross, scale),
});

/**
 * An unknown invoice, one of another company or an opening item is the read endpoint's NOT_FOUND.
 * Reads the invoice through `readInvoiceDetail` (the endpoint's own read) and the clock once: the
 * business day dates `overdueDays` only; `status` is the stored open item's.
 */
export async function readTradeInvoiceContext(
  repo: MasterDataRepository,
  input: AiInterpretRequest,
  clock?: InterpretClock,
): Promise<TradeInvoiceContext> {
  if (input.scope.kind !== "tradeInvoice") throw new TypeError("tradeInvoice scope expected");
  if (!clock) throw new TypeError("tradeInvoice needs the interpretation clock");
  const day = businessDay(clock.now());
  const detail = await readInvoiceDetail(repo, input.company, input.scope.documentId);
  const { document, openItem } = detail;
  const company = required(await repo.company(input.company));
  const scale = await currencyScale(repo, company, document.currency);
  const discounted = openItem.discountDate !== "" && Number(openItem.discountPercent) !== 0;
  return {
    scope: "tradeInvoice",
    teaching: input.teaching,
    language: input.language,
    side: document.side,
    currency: document.currency,
    accountingDate: document.accountingDate,
    documentDate: document.documentDate,
    dueDate: document.dueDate,
    discountDate: discounted ? openItem.discountDate : null,
    discountPercent: discounted ? openItem.discountPercent : null,
    businessDay: day,
    status: openItem.status,
    overdueDays: overdueDays(document.dueDate, day, openItem.status),
    poMatch: document.poMatch,
    fromOrder: document.orderId !== null,
    aiFilled: detail.aiFilled,
    totals: amounts(document.net, document.tax, document.gross, scale),
    remaining: amounts(
      openItem.remainingNet,
      openItem.remainingTax,
      openItem.remainingGross,
      scale,
    ),
    settlements: invoiceSettlementTotals(detail.settlements, openItem.itemId, scale),
    actions: invoiceActionTotals(detail.actions, openItem.itemId, scale),
    ...invoiceLineSummary(document.lines, scale),
  };
}

/** What the model is told about this scope; ai-interpret.ts adds the shared rules. */
export const tradeInvoiceInstructions = [
  "Interpret one posted purchase (`side` AP) or sales (`side` AR) invoice for an accounting",
  "student, in plain text only. Lead with the gross total in `totals` and what is left in",
  "`remaining`. Then the `status` of its open item: `open` with `overdueDays` above 0 means it fell",
  "due on `dueDate` and is that many days overdue on `businessDay`; `open` with 0 means it is not",
  "overdue yet; `settled` means it is fully settled; `cancelled` means it was cancelled and has no",
  "balance. Explain why the remainder differs from the total using `settlements` (count, cash",
  "paid and cash discount) and `actions` (count and amount of each adjustment for this invoice",
  "only). A credit creates its own credit item and reduces this invoice only once applied. Then",
  "give the amounts of the first lines in `lines`. When `omittedLines` is above 0 say that many",
  "lines are shown only in the page's table. Do not guess the party, products, accounts or",
  "document numbers; they are not sent. Amounts are decimal strings in `currency`.",
].join(" ");

/** AI-21 (D1038): the registry entry; one invoice, cut internally to 10 lines. */
export const tradeInvoiceScope = {
  accepts: acceptsTradeInvoice,
  read: readTradeInvoiceContext,
  rows: () => 1,
  maxRows: 1,
};
