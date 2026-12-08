import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { tradeQuoteCommandSchema } from "@erp/core/contracts";
import { App } from "../src/App.tsx";
import { label } from "../src/ui/index.ts";
import { tradeQuoteEn, tradeQuoteZh } from "../src/ui/trade-quote-labels.ts";
import { failure, response } from "./trade-orders-fixtures.ts";
import {
  FUTURE,
  PAST,
  SERVER_DAY,
  field,
  fillQuote,
  quoteDetail,
  quoteOf,
  quoteServer,
  save,
  stubQuotes,
  t,
  type,
} from "./support/trade-quotes-server.ts";

beforeEach(() => window.history.replaceState(null, "", "/#/trade-quotes"));
afterEach(() => {
  window.history.replaceState(null, "", "/");
  window.sessionStorage.clear();
  window.localStorage.clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("sales quotes (QUO-01)", () => {
  it("keeps zh and en labels in step", () => {
    expect(Object.keys(tradeQuoteZh).sort()).toEqual(Object.keys(tradeQuoteEn).sort());
  });

  it("is reachable from the shell navigation", async () => {
    window.history.replaceState(null, "", "/#/");
    stubQuotes(quoteServer());
    render(<App />);
    const link = screen.getByRole("link", { name: label("zh", "shell.tradeQuotes") });
    expect(link.getAttribute("href")).toBe("#/trade-quotes");
    fireEvent.click(link);
    expect(await screen.findByRole("heading", { name: t("tquo.title") })).toBeTruthy();
  });

  it("posts one valid quote command and opens the saved quote", async () => {
    const posts = stubQuotes(quoteServer());
    render(<App />);
    await fillQuote();
    save();
    expect(await screen.findByText(t("tquo.saved", { quoteId: "Q-1" }))).toBeTruthy();
    expect(posts).toHaveLength(1);
    expect(posts[0]?.url).toBe("/api/v1/trade/quotes");
    expect(tradeQuoteCommandSchema.parse(posts[0]?.body)).toMatchObject({
      company: "DEFAULT",
      quoteId: "Q-1",
      party: "CUST",
      quoteDate: "2020-01-01",
      validUntil: FUTURE,
      lines: [{ lineId: "L1", product: "GOODS", taxCode: "VAT", quantity: "10" }],
    });
    expect(await quoteDetail("Q-1")).toBeTruthy();
    expect(window.location.hash).toContain("quote=Q-1");
  });

  it("shows the server's field error next to the quote field", async () => {
    stubQuotes((_url, init) =>
      init?.method === "POST"
        ? failure(400, "INVALID_REQUEST", [
            { path: "validUntil", messageKey: "api.error.tradeDocument.validity" },
          ])
        : response({ items: [], nextCursor: null }),
    );
    render(<App />);
    await fillQuote();
    save();
    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText(new RegExp(t("tquo.validUntil")))).toBeTruthy();
    expect(field("tquo.validUntil").getAttribute("aria-invalid")).toBe("true");
  });

  it("lists open, expired and converted quotes with their status", async () => {
    stubQuotes(
      quoteServer([
        quoteOf("Q-OPEN", FUTURE),
        quoteOf("Q-OLD", PAST, "expired"),
        quoteOf("Q-DONE", PAST, "converted", "SO-9"),
      ]),
    );
    render(<App />);
    const list = await screen.findByRole("table", { name: t("tquo.list") });
    const status = (quoteId: string) =>
      within(within(list).getByRole("button", { name: quoteId }).closest("tr") as HTMLElement);
    expect(status("Q-OPEN").getByText(t("tquo.status.open"))).toBeTruthy();
    expect(status("Q-OLD").getByText(t("tquo.status.expired"))).toBeTruthy();
    expect(status("Q-DONE").getByText(t("tquo.status.converted"))).toBeTruthy();
  });

  it("converts an open quote and links to the new order", async () => {
    window.history.replaceState(null, "", "/#/trade-quotes?company=DEFAULT&quote=Q-OPEN");
    const posts = stubQuotes(quoteServer([quoteOf("Q-OPEN", FUTURE)]));
    render(<App />);
    const detail = await quoteDetail("Q-OPEN");
    const form = await within(detail).findByRole("form", { name: t("tquo.convertTitle") });
    type(within(form).getByLabelText(t("tquo.orderId")), "SO-1");
    fireEvent.click(within(form).getByRole("button", { name: t("tquo.convert") }));
    const link = await within(detail).findByRole("link", { name: t("tquo.toOrder") });
    expect(link.getAttribute("href")).toBe("#/trade-orders?company=DEFAULT&order=SO-1");
    expect(within(detail).getByText(t("tquo.convertedTo", { orderId: "SO-1" }))).toBeTruthy();
    expect(posts.map((post) => post.url)).toEqual(["/api/v1/trade/quotes/Q-OPEN/convert"]);
    expect(posts[0]?.body).toMatchObject({ company: "DEFAULT", orderId: "SO-1" });
  });

  it("explains why an expired quote cannot be converted", async () => {
    window.history.replaceState(null, "", "/#/trade-quotes?company=DEFAULT&quote=Q-OLD");
    stubQuotes(quoteServer([quoteOf("Q-OLD", PAST, "expired")]));
    render(<App />);
    const detail = await quoteDetail("Q-OLD");
    expect(
      await within(detail).findByText(t("tquo.expiredReason", { validUntil: PAST })),
    ).toBeTruthy();
    expect(within(detail).queryByRole("form")).toBeNull();
  });

  it("shows the expiry the server finds on convert and drops the convert form", async () => {
    window.history.replaceState(null, "", "/#/trade-quotes?company=DEFAULT&quote=Q-LATE");
    const quote = quoteOf("Q-LATE", "2026-03-31");
    let expired = false;
    stubQuotes((url, init) => {
      if (url.endsWith("/convert")) {
        expired = true;
        return failure(409, "CONFLICT", [
          { path: "quoteId", messageKey: "api.error.tradeDocument.expired" },
        ]);
      }
      return quoteServer([expired ? { ...quote, status: "expired" } : quote])(url, init);
    });
    render(<App />);
    const detail = await quoteDetail("Q-LATE");
    const form = await within(detail).findByRole("form", { name: t("tquo.convertTitle") });
    const orderDate = within(form).getByLabelText(t("tquo.orderDate"));
    fireEvent.change(orderDate, { target: { value: "2026-03-31" } });
    fireEvent.click(within(form).getByRole("button", { name: t("tquo.convert") }));
    expect(
      await within(detail).findByText(t("tquo.expiredReason", { validUntil: "2026-03-31" })),
    ).toBeTruthy();
    expect(within(detail).queryByRole("form")).toBeNull();
  });

  // D659: the browser's local date (noon UTC on 11-28 is 11-28 in every zone from UTC-11 to
  // UTC+11) is a day behind the server's; the defaults follow the server, so the quote is open.
  it("dates a new quote and its conversion by the server's business day, not the local date", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-28T12:00:00.000Z"));
    const posts = stubQuotes(quoteServer());
    render(<App />);
    await screen.findByRole("form", { name: t("tord.entry") });
    expect(field("tquo.quoteDate").value).toBe(SERVER_DAY);
    expect(field("tquo.validUntil").value).toBe(SERVER_DAY);
    type(field("tquo.quoteId"), "Q-1");
    type(field("tquo.customer"), "CUST");
    type(field("tord.product", "L1"), "GOODS");
    type(field("tord.taxCode", "L1"), "VAT");
    type(field("tord.quantity", "L1"), "10");
    type(field("tord.unitPrice", "L1"), "10");
    save();
    const detail = await quoteDetail("Q-1");
    expect(await within(detail).findByText(t("tquo.status.open"))).toBeTruthy();
    const form = await within(detail).findByRole("form", { name: t("tquo.convertTitle") });
    expect(within(form).getByLabelText<HTMLInputElement>(t("tquo.orderDate")).value).toBe(
      SERVER_DAY,
    );
    fireEvent.click(within(form).getByRole("button", { name: t("tquo.convert") }));
    expect(await within(detail).findByRole("link", { name: t("tquo.toOrder") })).toBeTruthy();
    expect(posts.map((post) => post.body)).toMatchObject([
      { quoteDate: SERVER_DAY, validUntil: SERVER_DAY },
      { orderId: "Q-1", orderDate: SERVER_DAY },
    ]);
  });

  // Review of D659: the app caches queries forever, yet a tab left open across UTC midnight must
  // date each newly opened form by the new day, without touching dates the user already typed.
  it("reads the business day again whenever a form opens, keeping dates the user typed", async () => {
    let serverDay = "2026-11-29";
    stubQuotes(quoteServer([quoteOf("Q-OPEN", FUTURE)]), () => serverDay);
    const entryDates = () => [field("tquo.quoteDate").value, field("tquo.validUntil").value];
    const openPage = (key: "shell.tradeOrders" | "shell.tradeQuotes") =>
      fireEvent.click(screen.getByRole("link", { name: label("zh", key) }));
    render(<App />);
    await screen.findByRole("form", { name: t("tord.entry") });
    expect(entryDates()).toEqual(["2026-11-29", "2026-11-29"]);

    serverDay = "2026-11-30";
    openPage("shell.tradeOrders");
    await waitFor(() => expect(screen.queryByRole("table", { name: t("tquo.list") })).toBeNull());
    openPage("shell.tradeQuotes");
    await screen.findByRole("table", { name: t("tquo.list") });
    await screen.findByRole("form", { name: t("tord.entry") });
    expect(entryDates()).toEqual(["2026-11-30", "2026-11-30"]);

    type(field("tquo.quoteDate"), "2026-12-05");
    serverDay = "2026-12-01";
    const list = screen.getByRole("table", { name: t("tquo.list") });
    fireEvent.click(within(list).getByRole("button", { name: "Q-OPEN" }));
    const convert = await within(await quoteDetail("Q-OPEN")).findByRole("form", {
      name: t("tquo.convertTitle"),
    });
    expect(within(convert).getByLabelText<HTMLInputElement>(t("tquo.orderDate")).value).toBe(
      "2026-12-01",
    );
    expect(entryDates()).toEqual(["2026-12-05", "2026-11-30"]);
  });
});
