// TORD-09: stock products in the order and quote suggestions (D676), and in-app links that stay
// on the router (D677). Leaving an unsaved draft is covered by trade-orders.test.tsx.
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { TradeDto } from "@erp/core/contracts";
import { App } from "../src/App.tsx";
import { quoteLabel } from "../src/ui/trade-quote-labels.ts";
import {
  company,
  fillOrder,
  party,
  product,
  response,
  retiredStockProduct,
  save,
  savedOrder,
  stockProduct,
  stubApi,
  t,
  tax,
  window2026,
} from "./trade-orders-fixtures.ts";

const service: TradeDto = {
  kind: "tradeProduct",
  code: "SERVICE",
  active: true,
  revision: 1,
  data: {
    ...window2026,
    name: "Fictional Service",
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
// Neither alphabetical nor grouped by type, so a sorted list would differ from the query's order.
const products = [service, product, stockProduct, retiredStockProduct];

/** Answers the order and quote pages' reads: `products` as the product query, empty lists else. */
function stubPages() {
  const lists: Record<string, TradeDto[]> = {
    tradeParty: [party],
    tradeProduct: products,
    taxCode: [tax],
  };
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>(async (path) => {
      const url = String(path);
      if (url.startsWith("/api/v1/companies"))
        return response({ items: [company], nextCursor: null });
      if (url === "/api/v1/trade/business-day") return response({ businessDay: "2026-04-01" });
      const kind = /^\/api\/v1\/trade\/(\w+)\?/u.exec(url)?.[1] ?? "";
      return response({ items: lists[kind] ?? [], nextCursor: null });
    }),
  );
}
const suggestedProducts = () =>
  [...document.querySelectorAll<HTMLOptionElement>("#tord-product-options option")].map(
    (option) => option.value,
  );
/** Opens `hash` and waits for its entry form, which the quote page names "new quote". */
const openPage = async (hash: string, formName: string) => {
  window.history.replaceState(null, "", `/#/${hash}`);
  stubPages();
  render(<App />);
  await screen.findByRole("form", { name: formName });
};

afterEach(() => {
  window.history.replaceState(null, "", "/");
  window.sessionStorage.clear();
  window.localStorage.clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("trade orders with stock products (TORD-09)", () => {
  it("lists stock products for purchase and sales orders", async () => {
    await openPage("trade-orders", t("tord.entry"));
    await waitFor(() => expect(suggestedProducts()).toEqual(["EXPENSE", "BOLT"]));
    fireEvent.change(screen.getByLabelText(t("tord.side")), { target: { value: "AR" } });
    expect(suggestedProducts()).toEqual(["SERVICE", "BOLT"]);
  });

  it("lists stock products on the quote page", async () => {
    await openPage("trade-quotes", quoteLabel("zh", "tord.entry"));
    await waitFor(() => expect(suggestedProducts()).toEqual(["SERVICE", "BOLT"]));
  });

  it("opens invoices from the saved notice without asking", async () => {
    window.history.replaceState(null, "", "/#/trade-orders");
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    stubApi(() => response(savedOrder, 201));
    render(<App />);
    await fillOrder();
    save();
    const notice = await waitFor(() => {
      const focused = document.activeElement as HTMLElement;
      expect(focused.classList.contains("tord-saved")).toBe(true);
      return focused;
    });
    // jsdom has no native Tab: the next tabbable element after the focused notice is its link.
    const [next] = [...notice.querySelectorAll<HTMLElement>("a[href], button, input, [tabindex]")];
    const link = within(notice).getByRole("link", { name: t("tord.toInvoices") });
    expect(next).toBe(link);
    link.focus();
    // Nor does jsdom activate a focused link on Enter; the click is the browser's activation.
    fireEvent.keyDown(link, { key: "Enter" });
    fireEvent.click(link);
    await waitFor(() => expect(window.location.hash).toBe("#/trade-invoices"));
    expect(confirm).not.toHaveBeenCalled();
  });

  it("keeps in-app links on the router", () => {
    const src = resolve(import.meta.dirname, "../src");
    const files = readdirSync(src, { recursive: true, encoding: "utf8" }).filter((file) =>
      /\.tsx?$/u.test(file),
    );
    const hits = files.flatMap((file) =>
      readFileSync(resolve(src, file), "utf8")
        .split("\n")
        .flatMap((line, index) => (line.includes('href="#/') ? [`${file}:${index + 1}`] : [])),
    );
    expect(files.length).toBeGreaterThan(0);
    expect(hits).toEqual([]);
  });
});
