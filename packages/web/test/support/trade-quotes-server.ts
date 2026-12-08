import { fireEvent, screen } from "@testing-library/react";
import { vi } from "vitest";
import type { TradeDto } from "@erp/core/contracts";
import { quoteLabel } from "../../src/ui/trade-quote-labels.ts";
import type { TradeOrderKey } from "../../src/ui/trade-order-labels.ts";
import type { TradeQuoteKey } from "../../src/ui/trade-quote-labels.ts";
import { company, failure, response, tax, window2026 } from "../trade-orders-fixtures.ts";

// QUO-01's stubbed quote server and entry helpers, shared by the quote page tests and AI-17's ✦.

export const t = (key: TradeQuoteKey | TradeOrderKey, params?: Record<string, string>) =>
  quoteLabel("zh", key, params);
export const FUTURE = "2099-12-31";
export const PAST = "2020-01-31";
/** The server's business day (UTC date) the stubbed API answers; D659 forms default to it. */
export const SERVER_DAY = "2026-11-29";

const customer: TradeDto = {
  kind: "tradeParty",
  code: "CUST",
  active: true,
  revision: 1,
  data: {
    ...window2026,
    name: "Fictional Customer",
    role: "customer",
    apProfile: null,
    arProfile: "REC",
    terms: "N30",
    allowedTaxCodes: ["VAT"],
    defaultDimensions: {},
  },
};
const goods: TradeDto = {
  kind: "tradeProduct",
  code: "GOODS",
  active: true,
  revision: 1,
  data: {
    ...window2026,
    name: "Fictional Goods",
    type: "service",
    expenseAccount: null,
    revenueAccount: "6000",
    inventoryAccount: null,
    cogsAccount: null,
    shrinkageAccount: null,
    overageAccount: null,
    allowedTaxCodes: ["VAT"],
    defaultDimensions: {},
  },
};
const line = {
  lineId: "L1",
  product: "GOODS",
  taxCode: "VAT",
  quantity: "10",
  unitPrice: "10",
  discountPercent: "0",
  taxableCharge: "0",
  lineNo: 1,
  net: 10000,
  tax: 1300,
  gross: 11300,
};
export type QuoteStatus = "open" | "expired" | "converted";
/** A stored quote as the server answers it; the status is the server's, never the browser's. */
export const quoteOf = (
  quoteId: string,
  validUntil: string,
  status: QuoteStatus = "open",
  orderId: string | null = null,
) => ({
  quoteId,
  party: "CUST",
  currency: "CNY",
  quoteDate: "2020-01-01",
  validUntil,
  priceIncludesTax: false,
  rounding: "line" as const,
  recordedAt: "2020-01-01T08:00:00.000Z",
  orderId,
  status,
  commandHash: "c".repeat(64),
  aiFilled: false,
  lines: [line],
});
export type Quote = ReturnType<typeof quoteOf>;
export const rowOf = ({ lines, commandHash, ...header }: Quote) => ({
  ...header,
  lineCount: lines.length,
  net: 10000,
  tax: 1300,
  gross: 11300,
});
export const orderOf = (orderId: string, orderDate: string) => ({
  orderId,
  side: "AR",
  party: "CUST",
  currency: "CNY",
  orderDate,
  priceIncludesTax: false,
  rounding: "line",
  commandHash: "d".repeat(64),
  recordedAt: "2026-04-01T08:00:00.000Z",
  aiFilled: false,
  lines: [line],
});

export type Handler = (url: string, init?: RequestInit) => Response | Promise<Response>;
const masterData: Record<string, TradeDto> = {
  tradeParty: customer,
  tradeProduct: goods,
  taxCode: tax,
};

/** Answers master data from fixtures, the business day from `businessDay`, and sends every
 * /trade/quotes call to `onQuotes`. */
export function stubQuotes(
  onQuotes: Handler,
  businessDay = () => SERVER_DAY,
  other: (url: string, init?: RequestInit) => Response | undefined = () => undefined,
) {
  const posts: { url: string; body: unknown }[] = [];
  const fetchMock = vi.fn<typeof fetch>().mockImplementation(async (path, init) => {
    const url = String(path);
    const kind = /^\/api\/v1\/trade\/(\w+)\?/u.exec(url)?.[1] ?? "";
    if (url.startsWith("/api/v1/companies"))
      return response({ items: [company], nextCursor: null });
    if (url === "/api/v1/trade/business-day") return response({ businessDay: businessDay() });
    if (kind in masterData) return response({ items: [masterData[kind]], nextCursor: null });
    if (url.startsWith("/api/v1/trade/quotes")) {
      if (init?.method === "POST") posts.push({ url, body: JSON.parse(String(init.body)) });
      return onQuotes(url, init);
    }
    return other(url, init) ?? response({}, 404);
  });
  vi.stubGlobal("fetch", fetchMock);
  return posts;
}

/** A store of saved quotes behind GET list/detail and POST create/convert; it dates like the
 * server, so a new quote is expired only once SERVER_DAY passes its validUntil. */
export function quoteServer(initial: Quote[] = []) {
  const quotes = new Map(initial.map((quote) => [quote.quoteId, quote]));
  const handler: Handler = (url, init) => {
    const path = url.split("?")[0] ?? "";
    const id = decodeURIComponent(/\/quotes\/([^/]+)/u.exec(path)?.[1] ?? "");
    if (init?.method !== "POST" && path === "/api/v1/trade/quotes")
      return response({ items: [...quotes.values()].map(rowOf), nextCursor: null });
    if (init?.method !== "POST")
      return quotes.has(id) ? response(quotes.get(id)) : failure(404, "NOT_FOUND", []);
    if (path.endsWith("/convert")) {
      const body = JSON.parse(String(init.body)) as { orderId: string; orderDate: string };
      quotes.set(id, { ...(quotes.get(id) as Quote), orderId: body.orderId, status: "converted" });
      return response(orderOf(body.orderId, body.orderDate), 201);
    }
    const command = JSON.parse(String(init.body)) as { quoteId: string; validUntil: string };
    const saved = quoteOf(
      command.quoteId,
      command.validUntil,
      command.validUntil < SERVER_DAY ? "expired" : "open",
    );
    quotes.set(saved.quoteId, saved);
    return response(saved, 201);
  };
  return handler;
}

export const field = (key: TradeQuoteKey | TradeOrderKey, lineId?: string) =>
  screen.getByLabelText<HTMLInputElement>(lineId ? `${t(key)} ${lineId}` : t(key));
export const type = (input: HTMLInputElement, value: string) =>
  fireEvent.change(input, { target: { value } });

export async function fillQuote() {
  await screen.findByRole("form", { name: t("tord.entry") });
  type(field("tquo.quoteId"), "Q-1");
  type(field("tquo.customer"), "CUST");
  type(field("tquo.quoteDate"), "2020-01-01");
  type(field("tquo.validUntil"), FUTURE);
  type(field("tord.product", "L1"), "GOODS");
  type(field("tord.taxCode", "L1"), "VAT");
  type(field("tord.quantity", "L1"), "10");
  type(field("tord.unitPrice", "L1"), "10");
}
export const save = () => fireEvent.click(screen.getByRole("button", { name: t("tord.save") }));
export const quoteDetail = (quoteId: string) =>
  screen.findByRole("region", { name: t("tquo.detail", { quoteId }) });
