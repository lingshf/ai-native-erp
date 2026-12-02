import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { tradeOrderCommandSchema } from "@erp/core/contracts/trade-documents";
import { App } from "../src/App.tsx";
import { label, preferenceStorageKey } from "../src/ui/index.ts";
import { orderLabel } from "../src/ui/trade-order-labels.ts";
import { quoteLabel } from "../src/ui/trade-quote-labels.ts";
import { setUpInvoicePageTests } from "./support/trade-invoice-fixtures.ts";
import { jpyOrder, serveFx } from "./support/fx-interim-fixtures.ts";
import { currencyReply } from "./support/fx-entry-fixtures.ts";
import { invoicingOf, response } from "./trade-orders-fixtures.ts";

// FX-08b acceptance b4: a foreign order comes into the invoice entry in its own currency; an order
// is entered in USD; a foreign quote converts into an order (the server keeps the quote currency).
setUpInvoicePageTests();

const usdOrder = { ...jpyOrder, orderId: "PO-USD", currency: "USD" };
type Request = { url: string; body: string; method: string };

/** The FX fixtures, plus a USD order, the currency register, order saves and quote conversion. */
function serve() {
  const api = serveFx({});
  const fx = globalThis.fetch;
  const sent: Request[] = [];
  const answer = (url: string, init?: RequestInit) => {
    const path = url.split("?")[0] ?? "";
    const body = String(init?.body ?? "");
    sent.push({ url: path, body, method: init?.method ?? "GET" });
    const currencies = currencyReply(path);
    if (currencies) return currencies;
    if (path === "/api/v1/trade/orders/PO-USD") return response(usdOrder);
    if (path === "/api/v1/trade/orders/PO-USD/invoicing")
      return response(invoicingOf(usdOrder, []));
    if (path === "/api/v1/trade/orders" && init?.method === "POST")
      return response({ ...usdOrder, ...JSON.parse(body) }, 201);
    if (path === "/api/v1/trade/quotes/Q-JPY/convert")
      return response({ ...jpyOrder, ...JSON.parse(body) }, 201);
    return fx(url, init);
  };
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>().mockImplementation(async (path, init) => answer(String(path), init)),
  );
  const posts = (path: string) =>
    sent.filter((request) => request.url === path && request.method === "POST");
  return { api, posts };
}
const visit = (path: string) => {
  window.history.replaceState(null, "", `/#/${path}`);
  render(<App />);
};

beforeEach(() =>
  localStorage.setItem(
    preferenceStorageKey,
    JSON.stringify({ language: "zh", theme: "red", teaching: false }),
  ),
);
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});

it("(b4) takes a USD order into the invoice draft in USD with its prices", async () => {
  serve();
  visit("trade-invoices?company=DEFAULT&fromOrder=PO-USD");
  const orderId = await screen.findByLabelText<HTMLInputElement>(label("zh", "tinv.orderId"));
  await waitFor(() => expect(orderId.value).toBe("PO-USD"));
  expect(screen.getByLabelText<HTMLSelectElement>("币种").value).toBe("USD");
  const price = screen.getByLabelText<HTMLInputElement>(`${label("zh", "tinv.unitPrice")} L1`);
  expect(price.value).toBe("10");
  expect(document.body.textContent).not.toMatch(/FX-08|暂不/u);
});

it("(b4) enters and saves an order in USD", async () => {
  const { posts } = serve();
  visit("trade-orders");
  const select = await screen.findByLabelText<HTMLSelectElement>("币种");
  expect(select.value).toBe("EUR");
  fireEvent.focus(select);
  await within(select).findByRole("option", { name: "USD" });
  expect(within(select).queryByRole("option", { name: "GBP" })).toBeNull();
  fireEvent.change(select, { target: { value: "USD" } });
  const field = (key: Parameters<typeof orderLabel>[1], line = "") =>
    screen.getByLabelText(`${orderLabel("zh", key)}${line}`);
  fireEvent.change(field("tord.orderId"), { target: { value: "PO-USD" } });
  fireEvent.change(field("tord.party"), { target: { value: "V1" } });
  fireEvent.change(field("tord.product", " L1"), { target: { value: "EXPENSE" } });
  fireEvent.change(field("tord.taxCode", " L1"), { target: { value: "VAT" } });
  fireEvent.change(field("tord.unitPrice", " L1"), { target: { value: "10" } });
  fireEvent.click(screen.getByRole("button", { name: orderLabel("zh", "tord.save") }));
  await waitFor(() => expect(posts("/api/v1/trade/orders")).toHaveLength(1));
  const command = tradeOrderCommandSchema.parse(JSON.parse(posts("/api/v1/trade/orders")[0].body));
  expect(command.currency).toBe("USD");
});

it("(b4) converts a JPY quote into an order", async () => {
  const { posts } = serve();
  visit("trade-quotes?company=DEFAULT&quote=Q-JPY");
  const form = await screen.findByRole("form", { name: quoteLabel("zh", "tquo.convertTitle") });
  const convert = within(form).getByRole("button", { name: quoteLabel("zh", "tquo.convert") });
  await waitFor(() => expect(convert.matches(":disabled")).toBe(false));
  fireEvent.click(convert);
  await waitFor(() => expect(posts("/api/v1/trade/quotes/Q-JPY/convert")).toHaveLength(1));
  expect(JSON.parse(posts("/api/v1/trade/quotes/Q-JPY/convert")[0].body)).not.toHaveProperty(
    "currency",
  );
});
