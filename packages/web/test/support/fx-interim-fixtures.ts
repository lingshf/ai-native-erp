import { vi } from "vitest";
import { tradeActionConfirmSchema } from "@erp/core/contracts";
import { detail, documentId, error, response, row, uuid } from "./trade-invoice-fixtures.ts";
import { invoicingOf, savedOrder } from "../trade-orders-fixtures.ts";
import { empty } from "../../src/trade-adjustments/action-draft.ts";
import { currencyCode, currencyRead, type CurrencyReply } from "./fx-amounts-fixtures.ts";
import { actionPreview } from "./fx-action-results.ts";

// An EUR company (scale 2) whose API also answers JPY (scale 0) and USD (scale 2) records:
// JPY 1235 reads "1,235 JPY", USD 123450 reads "1,234.50 USD" (FX-08a).

export const eurCompany = {
  code: "DEFAULT",
  name: "Fictional",
  currency: "EUR",
  scale: 2,
  year: 2026,
  closeMode: "annual",
  revision: 1,
};
export const ids = {
  eur: uuid(11),
  jpy: uuid(12),
  usd: uuid(13),
  usdFar: uuid(14),
  eurFar: uuid(15),
  usdAdvance: uuid(16),
};
const gross = { EUR: 4321, JPY: 1235, USD: 123450 } as const;
// FX-13a (D828): each open item's balance in EUR, the accounting currency — 43.21, 8.65 and 1,135.74.
const accounting = { EUR: 4321, JPY: 865, USD: 113574 } as const;
type Currency = keyof typeof gross;

type Kind = "invoice" | "advance";
export function openItem(itemId: string, externalNo: string, currency: Currency, kind?: Kind) {
  const amount = gross[currency];
  return {
    kind: kind ?? ("invoice" as Kind),
    itemId,
    side: "AP" as const,
    party: "V1",
    externalNo,
    controlAccount: "2100",
    dimensions: {},
    segments: [{ dimensions: {}, gross: amount, remainingGross: amount }],
    currency,
    accountingDate: "2026-01-20",
    documentDate: "2026-01-18",
    dueDate: "2026-02-17",
    discountDate: "2026-01-25",
    discountPercent: "0",
    allowPartialDiscount: false,
    gross: amount,
    net: amount,
    tax: 0,
    remainingGross: amount,
    remainingNet: amount,
    remainingTax: 0,
    status: "open" as const,
    revision: 1,
  };
}
export type OpenItem = ReturnType<typeof openItem>;
export const items = {
  eur: openItem(ids.eur, "INV-EUR", "EUR"),
  jpy: openItem(ids.jpy, "INV-JPY", "JPY"),
  usd: openItem(ids.usd, "INV-USD", "USD"),
  usdFar: openItem(ids.usdFar, "INV-USD-FAR", "USD"),
  eurFar: openItem(ids.eurFar, "INV-EUR-FAR", "EUR"),
  usdAdvance: openItem(ids.usdAdvance, "ADV-USD", "USD", "advance"),
};

const reportItem = (item: OpenItem) => ({
  kind: item.kind,
  side: item.side,
  documentId: item.itemId,
  party: item.party,
  currency: item.currency,
  externalNo: item.externalNo,
  version: 1,
  currentVersion: 1,
  accountingDate: item.accountingDate,
  documentDate: item.documentDate,
  dueDate: item.dueDate,
  remainingNetMinor: item.remainingNet,
  remainingTaxMinor: 0,
  remainingGrossMinor: item.remainingGross,
  remainingAccGrossMinor: accounting[item.currency],
  overdueDays: 0,
  ageingBucket: "notDue",
  controlAccount: item.controlAccount,
  sourceReference: `TRADE-AP-INV:${item.itemId}`,
  journalId: uuid(3),
});
const group = (item: OpenItem) => ({
  currency: item.currency,
  invoiceGrossMinor: item.gross,
  notDue: item.gross,
  overdue1_30: 0,
  overdue31_60: 0,
  overdue61_90: 0,
  overdue91Plus: 0,
  creditGrossMinor: 0,
  advanceGrossMinor: 0,
  accGrossMinor: accounting[item.currency],
});
export const itemDetail = (item: OpenItem) => ({
  company: "DEFAULT",
  asOf: null,
  selected: reportItem(item),
  current: item,
  document: null,
  originalDocumentId: null,
  settlements: [],
  actions: [],
});

const base = detail();
export const jpyInvoice = {
  ...base,
  document: { ...base.document, currency: "JPY" },
  calculation: { ...base.calculation, currency: "JPY", scale: 0 },
  openItem: { ...base.openItem, currency: "JPY" },
};

/** A credit draft or a cancel confirmation as the adjustments page stores it in sessionStorage. */
export function storeAction(item: OpenItem, pending: boolean) {
  const draft = { ...empty(), kind: pending ? "cancel" : "credit", sourceId: item.itemId };
  const { actionId, accountingDate, documentDate, taxDate } = draft;
  const command = {
    ...{ company: "DEFAULT", actionId, kind: "cancel", accountingDate, documentDate, taxDate },
    ...{ itemId: item.itemId, revision: 1, relatedRevision: null, reason: "Fictional" },
  };
  const confirmation = pending
    ? tradeActionConfirmSchema.parse({
        ...{ command, fingerprint: "a".repeat(64), idempotencyKey: uuid(77) },
        confirmation: "POST",
      })
    : null;
  const lines = [{ id: uuid(78), sourceLineId: "L1", quantity: "1" }];
  const saved = { draft: { ...draft, lines, reason: "Fictional" }, pending: confirmation };
  sessionStorage.setItem("erp.tradeActions.v1.DEFAULT", JSON.stringify(saved));
  return confirmation;
}

/** The receipt of a confirmed action: what its preview showed, posted. */
function receipt(body: ReturnType<typeof tradeActionConfirmSchema.parse>, realized: number) {
  const { journal: _journal, ...result } = actionPreview(
    JSON.stringify(body.command),
    find,
    realized,
  );
  return {
    ...result,
    fingerprint: body.fingerprint,
    company: "DEFAULT",
    actionId: body.command.actionId,
    idempotencyKey: body.idempotencyKey,
    sourceRef: `TRADE-${body.command.kind.toUpperCase()}:${body.command.actionId}`,
    journalIds: [body.command.actionId],
    postedAt: "2026-01-25T10:00:00.000Z",
  };
}

// A JPY order and quote; the workspaces open them read-only.
export const jpyOrder = { ...savedOrder, orderId: "PO-JPY", currency: "JPY" };
const { commandHash, lines, orderDate, ...orderRow } = jpyOrder;
const { side, orderId, ...quoteRow } = orderRow;
const amounts = { lineCount: 1, net: 10000, tax: 1300, gross: 11300 };
const quote = { quoteId: "Q-JPY", quoteDate: "2026-01-01", validUntil: "2099-12-31" };
const jpyQuote = { ...quoteRow, ...quote, orderId: null, status: "open", commandHash, lines };
const list = (row: object) => ({ items: [{ ...row, ...amounts }], nextCursor: null });
const tradeDocuments: Record<string, unknown> = {
  "/api/v1/trade/orders": list({ ...orderRow, orderDate, invoicing: "none" }),
  "/api/v1/trade/orders/PO-JPY": jpyOrder,
  "/api/v1/trade/orders/PO-JPY/invoicing": invoicingOf(jpyOrder, []),
  "/api/v1/trade/quotes": list({ ...quoteRow, ...quote, orderId: null, status: "open" }),
  "/api/v1/trade/quotes/Q-JPY": jpyQuote,
  "/api/v1/trade/business-day": { businessDay: "2026-01-20" },
};

type Options = {
  /** Open items on the first page; a second page (the far items) stays unloaded. */
  firstPage?: OpenItem[];
  /** Ageing rows; the totals hold one group per row. */
  report?: OpenItem[];
  itemRead?: (item: OpenItem) => Response | Promise<Response>;
  /** The by-code currency read; JPY and USD by default. */
  currency?: CurrencyReply;
  /** The realized difference a foreign action previews, in EUR minor units. */
  realized?: number;
  /** The invoice the invoice list and detail show; the JPY invoice by default. */
  invoice?: typeof jpyInvoice;
};
const all = Object.values(items);
const find = (id: string) => all.find((item) => item.itemId === id) ?? items.eurFar;
const readItem = (item: OpenItem) => response(itemDetail(item));

/** Serves every page this test opens and records each request with its body. */
export function serveFx({ firstPage = [items.eur, items.jpy, items.usd], ...options }: Options) {
  const requests: { url: string; body: string }[] = [];
  const answer = (url: string, body: string) => {
    const path = url.split("?")[0] ?? "";
    const item = all.find((entry) => path.endsWith(`/open-items/${entry.itemId}`));
    if (path === "/api/v1/companies") return response({ items: [eurCompany], nextCursor: null });
    if (path === "/api/v1/trade/reports/open-items") {
      const rows = options.report ?? [items.eur, items.jpy];
      const report = { company: "DEFAULT", basis: "current", asOf: null, ageingDate: "2026-01-31" };
      const grossMinor = rows.reduce((sum, row) => sum + accounting[row.currency], 0);
      const accountingTotal = { currency: "EUR", grossMinor };
      const page = { items: rows.map(reportItem), totals: rows.map(group), accountingTotal };
      return response({ ...report, snapshot: "a".repeat(64), ...page, nextCursor: null });
    }
    if (item) return (options.itemRead ?? readItem)(item);
    const code = currencyCode(path);
    if (code) return (options.currency ?? currencyRead)(code);
    if (path === "/api/v1/trade/open-items")
      return response({ items: firstPage, nextCursor: "P2" });
    if (path === "/api/v1/trade/actions/preview")
      return response(actionPreview(body, find, options.realized ?? -1234));
    if (path === "/api/v1/trade/actions")
      return response(receipt(JSON.parse(body), options.realized ?? -1234), 201);
    const invoice = options.invoice ?? jpyInvoice;
    if (path === "/api/v1/trade/invoices") {
      const listed = { ...row(invoice), currency: invoice.document.currency };
      return response({ items: [listed], nextCursor: null });
    }
    if (path === `/api/v1/trade/invoices/${documentId}`) return response(invoice);
    const document = tradeDocuments[path];
    if (document) return response(document);
    return error(404, "NOT_FOUND");
  };
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>().mockImplementation(async (path, init) => {
      const body = String(init?.body ?? "");
      requests.push({ url: String(path), body });
      return answer(String(path), body);
    }),
  );
  const sent = (path: string) => requests.filter((request) => request.url === path);
  return {
    requests,
    previews: () => sent("/api/v1/trade/actions/preview"),
    posts: () => sent("/api/v1/trade/actions"),
    reads: (item: OpenItem) => requests.filter((request) => request.url.includes(item.itemId)),
  };
}
