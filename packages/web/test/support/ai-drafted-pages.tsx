import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { App } from "../../src/App.tsx";
import { label, type Language } from "../../src/ui/index.ts";
import { orderLabel } from "../../src/ui/trade-order-labels.ts";
import { quoteLabel } from "../../src/ui/trade-quote-labels.ts";
import { detailLabel } from "../../src/ui/trade-invoice-detail-labels.ts";
import { company, savedOrder } from "../trade-orders-fixtures.ts";
import { companiesOf, json, stubFetch } from "./ai-origin.ts";
import { detail, detailPath, row } from "./trade-invoice-fixtures.ts";

// AI-10 (AC9): each document type's list and detail, served with or without the AI label.

export type DraftedPage = {
  /** The document number the list mark sits beside. */
  number: string;
  table: HTMLElement;
  /** Opens the document and resolves once its loaded detail shows. */
  openDetail: () => Promise<HTMLElement>;
};
export type OpenPage = (language: Language, aiFilled: boolean) => Promise<DraftedPage>;

const list = (item: unknown) => json({ items: [item], nextCursor: null });
const empty = () => json({ items: [], nextCursor: null });

export const journalId = "00000000-0000-4000-8000-000000000088";
const postedLine = (account: string, debit: number, credit: number) => ({
  ...{ account, debit, credit, dimensions: {}, dimensionOrigins: {}, role: "business" },
  ...{ suspense: null, historical: null, balancing: null, group: null },
});
export const journalEntry = (aiFilled: boolean) => ({
  ...{ kind: "normal", role: "normal", debit: 100, credit: 100 },
  lines: [postedLine("1000", 100, 0), postedLine("4000", 0, 100)],
  ...{ id: journalId, sourceRef: "JV-AI", date: "2026-01-15", documentDate: "2026-01-15" },
  ...{ taxDate: "2026-01-15", module: null, memo: "Posted", operation: "journal" },
  ...{ postedAt: "2026-01-15T10:00:00.000Z", fingerprint: "a".repeat(64), aiFilled },
});

export const openJournal: OpenPage = async (language, aiFilled) => {
  window.history.replaceState(null, "", "/#/journals");
  const entry = journalEntry(aiFilled);
  stubFetch(companiesOf(company), (url) => {
    const path = url.split("?")[0];
    if (path === "/api/v1/accounts" || path === "/api/v1/dimensions") return empty();
    if (path === "/api/v1/journals") {
      const { id, date, sourceRef, memo, operation } = entry;
      return list({ id, date, sourceRef, memo, operation, revision: null, aiFilled });
    }
    if (path === `/api/v1/journals/${journalId}`)
      return json({ entry, chain: [], businessEventId: null });
    return undefined;
  });
  render(<App />);
  const view = await screen.findByRole("button", {
    name: `${label(language, "journal.view")} JV-AI`,
  });
  return {
    number: "JV-AI",
    table: view.closest("table") as HTMLElement,
    openDetail: async () => {
      fireEvent.click(view);
      const heading = await screen.findByRole("heading", { name: "JV-AI · 2026-01-15" });
      return heading.closest("section") as HTMLElement;
    },
  };
};

export const openOrder: OpenPage = async (language, aiFilled) => {
  window.history.replaceState(null, "", "/#/trade-orders");
  const order = { ...savedOrder, aiFilled };
  const { lines, commandHash, ...header } = order;
  const summary = { ...header, lineCount: 1, net: 10000, tax: 1300, gross: 11300 };
  stubFetch(companiesOf(company), (url) => {
    if (/^\/api\/v1\/trade\/(tradeParty|tradeProduct|taxCode)\?/u.test(url)) return empty();
    if (url.startsWith("/api/v1/trade/orders?")) return list({ ...summary, invoicing: "none" });
    if (url.startsWith("/api/v1/trade/orders/PO-1/invoicing?"))
      return json({
        order,
        invoiced: [{ lineId: "L1", invoicedQuantity: "0", creditedQuantity: "0" }],
      });
    if (url.startsWith("/api/v1/trade/orders/PO-1?")) return json(order);
    return undefined;
  });
  render(<App />);
  const table = await screen.findByRole("table", { name: orderLabel(language, "tord.list") });
  const open = await within(table).findByRole("button", { name: "PO-1" });
  return {
    number: "PO-1",
    table,
    openDetail: () => {
      fireEvent.click(open);
      return waitFor(() => {
        const result = document.querySelector<HTMLElement>(".tord-lookup-result");
        if (!result) throw new Error("The order lookup result is not shown");
        return result;
      });
    },
  };
};

export const openQuote: OpenPage = async (language, aiFilled) => {
  window.history.replaceState(null, "", "/#/trade-quotes");
  const quote = {
    ...{ quoteId: "Q-1", party: "CUST", currency: "CNY", quoteDate: "2020-01-01" },
    ...{ validUntil: "2099-12-31", priceIncludesTax: false, rounding: "line" },
    ...{ recordedAt: "2020-01-01T08:00:00.000Z", orderId: null, status: "open" },
    ...{ commandHash: "c".repeat(64), aiFilled, lines: savedOrder.lines },
  };
  const { lines, commandHash, ...header } = quote;
  stubFetch(companiesOf(company), (url) => {
    if (url === "/api/v1/trade/business-day") return json({ businessDay: "2026-11-29" });
    if (/^\/api\/v1\/trade\/(tradeParty|tradeProduct|taxCode)\?/u.test(url)) return empty();
    if (url.startsWith("/api/v1/trade/quotes?"))
      return list({ ...header, lineCount: 1, net: 10000, tax: 1300, gross: 11300 });
    if (url.startsWith("/api/v1/trade/quotes/Q-1?")) return json(quote);
    return undefined;
  });
  render(<App />);
  const table = await screen.findByRole("table", { name: quoteLabel(language, "tquo.list") });
  const open = await within(table).findByRole("button", { name: "Q-1" });
  return {
    number: "Q-1",
    table,
    openDetail: async () => {
      fireEvent.click(open);
      const name = quoteLabel(language, "tquo.detail", { quoteId: "Q-1" });
      const region = await screen.findByRole("region", { name });
      await within(region).findByText(quoteLabel(language, "tquo.status.open"));
      return region;
    },
  };
};

/** The invoice dialog needs the showModal stub of setUpInvoicePageTests(). */
export const openInvoice: OpenPage = async (language, aiFilled) => {
  window.history.replaceState(null, "", "/#/trade-invoices");
  const value = { ...detail(), aiFilled };
  stubFetch(companiesOf(company), (url) => {
    if (url === detailPath) return json(value);
    if (url.startsWith("/api/v1/trade/invoices?")) return list({ ...row(value), aiFilled });
    return undefined;
  });
  render(<App />);
  const table = await screen.findByRole("table", { name: label(language, "tinv.list") });
  const open = await within(table).findByRole("button", {
    name: `${detailLabel(language, "tinv.detail.open")} INV-1`,
  });
  return {
    number: "INV-1",
    table,
    openDetail: async () => {
      fireEvent.click(open);
      const name = `${detailLabel(language, "tinv.detail.title")} · INV-1`;
      const dialog = await screen.findByRole("dialog", { name });
      await within(dialog).findAllByText("RENT");
      return dialog;
    },
  };
};
