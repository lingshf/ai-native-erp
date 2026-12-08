import { checkedCode, formatMicros, formatMinor, quantityMicros } from "@erp/core/domain";
import type { TradeOrder, TradeOrderInvoicingStatus } from "@erp/core/domain";
import {
  orderLineRemaining,
  tradeOrderInvoicingStatus,
} from "@erp/core/contracts/trade-order-remaining";
import type { MasterDataRepository } from "../master-data.ts";
import { required } from "../trade-item-detail.ts";
import type { AiInterpretRequest } from "./index.ts";
import { currencyScale } from "./trade-amounts.ts";

export const TRADE_ORDER_MAX_LINES = 10;

type Amounts = { readonly net: string; readonly tax: string; readonly gross: string };
type Invoiced = { readonly micros: bigint; readonly creditedMicros: bigint };
type Line = Amounts & {
  readonly lineNo: number;
  readonly quantity: string;
  readonly unitPrice: string;
  readonly discountPercent: string;
  readonly invoicedQuantity: string;
  readonly creditedQuantity: string;
  readonly remaining: string;
};
/**
 * AI-16 `tradeOrder` (AI epic §2.1, D1008): the only keys sent for this scope, beside the shared
 * `scope`, `teaching` and `language`. One order as its detail page shows it; amounts are decimal
 * strings in the order currency. Never the order number, party, product, tax code, line id,
 * hash, timestamps, or any invoice or credit note.
 */
export interface TradeOrderContext {
  readonly scope: "tradeOrder";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly side: "purchase" | "sales";
  readonly currency: string;
  readonly orderDate: string;
  readonly priceIncludesTax: boolean;
  readonly rounding: TradeOrder["rounding"];
  readonly aiFilled: boolean;
  /** Sums over every line, listed or not. */
  readonly totals: Amounts;
  readonly invoicing: TradeOrderInvoicingStatus;
  readonly lineCount: number;
  /** By `lineNo`, at most 10. */
  readonly lines: readonly Line[];
  readonly omittedLines: number;
}

export function acceptsTradeOrder({ scope }: AiInterpretRequest): boolean {
  if (scope.kind !== "tradeOrder") return false;
  try {
    checkedCode(scope.orderId);
    return true;
  } catch {
    return false;
  }
}

const none: Invoiced = { micros: 0n, creditedMicros: 0n };

/** Line amounts summed over every line, as the order page's total row. */
function orderTotals(order: TradeOrder, scale: number): Amounts {
  const sum = (key: keyof Amounts) => order.lines.reduce((total, line) => total + line[key], 0);
  return {
    net: formatMinor(sum("net"), scale),
    tax: formatMinor(sum("tax"), scale),
    gross: formatMinor(sum("gross"), scale),
  };
}

/** The first 10 lines by `lineNo`, without their id, product or tax code. */
function lineSummary(
  order: TradeOrder,
  invoiced: ReadonlyMap<string, Invoiced>,
  scale: number,
): { lines: Line[]; omittedLines: number } {
  const listed = [...order.lines]
    .sort((left, right) => left.lineNo - right.lineNo)
    .slice(0, TRADE_ORDER_MAX_LINES);
  const lines = listed.map((line): Line => {
    const done = invoiced.get(line.lineId) ?? none;
    const invoicedQuantity = formatMicros(done.micros);
    return {
      lineNo: line.lineNo,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      discountPercent: line.discountPercent,
      net: formatMinor(line.net, scale),
      tax: formatMinor(line.tax, scale),
      gross: formatMinor(line.gross, scale),
      invoicedQuantity,
      creditedQuantity: formatMicros(done.creditedMicros),
      remaining: orderLineRemaining(line.quantity, invoicedQuantity),
    };
  });
  return { lines, omittedLines: order.lines.length - lines.length };
}

/**
 * An unknown order, or one of another company, is the detail endpoint's NOT_FOUND. Two order
 * reads, as `GET …/orders/:orderId/invoicing`: the order, then `tradeOrderInvoiced` for its lines
 * (one aggregate and one credit statement). D1014: plus fixed single-row lookups, never per line —
 * the company (amount scale), the currency only for a foreign order, and the AI origin (`aiFilled`).
 */
export async function readTradeOrderContext(
  repo: MasterDataRepository,
  input: AiInterpretRequest,
): Promise<TradeOrderContext> {
  if (input.scope.kind !== "tradeOrder") throw new TypeError("tradeOrder scope expected");
  const { company, scope } = input;
  const order = required(await repo.tradeOrder(company, scope.orderId));
  const rows = await repo.tradeOrderInvoiced(
    company,
    order.orderId,
    order.lines.map((line) => line.lineId),
  );
  const invoiced = new Map(rows.map((row) => [row.orderLineId, row]));
  const scale = await currencyScale(repo, required(await repo.company(company)), order.currency);
  return {
    scope: "tradeOrder",
    teaching: input.teaching,
    language: input.language,
    side: order.side === "AR" ? "sales" : "purchase",
    currency: order.currency,
    orderDate: order.orderDate,
    priceIncludesTax: order.priceIncludesTax,
    rounding: order.rounding,
    aiFilled: await repo.aiOrigin(company, "tradeOrder", order.orderId),
    totals: orderTotals(order, scale),
    invoicing: tradeOrderInvoicingStatus(
      order.lines.map((line) => ({
        ordered: quantityMicros(line.quantity),
        invoiced: (invoiced.get(line.lineId) ?? none).micros,
      })),
    ),
    lineCount: order.lines.length,
    ...lineSummary(order, invoiced, scale),
  };
}

/** What the model is told about this scope; ai-interpret.ts adds the shared rules. */
export const tradeOrderInstructions = [
  "Interpret one purchase or sales order for an accounting student, in plain text only.",
  "Say whether it is a purchase or a sales order, quote `totals.gross` in `currency` and the",
  "`invoicing` status (none, partial or full). For each entry of `lines` quote `remaining`, the",
  "quantity still to invoice; `invoicedQuantity` is already net of credit notes and",
  "`creditedQuantity` above 0 means a credit note reversed part of an invoice. When",
  "`omittedLines` is above 0 say that many more lines are on the page. An order itself posts",
  "nothing; receivables or payables are recognised when it is invoiced. Do not guess the order",
  "number, party, products, tax codes or invoices; they are not sent. Amounts are decimal strings.",
].join(" ");

/** AI-16 (D1008): the registry entry; one order, cut internally to 10 lines. */
export const tradeOrderScope = {
  accepts: acceptsTradeOrder,
  read: readTradeOrderContext,
  rows: () => 1,
  maxRows: 1,
};
