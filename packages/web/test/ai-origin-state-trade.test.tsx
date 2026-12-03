import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TradeDto } from "@erp/core/contracts";
import { App } from "../src/App.tsx";
import { type AiHandoff, offerAiHandoff } from "../src/ai-handoff.ts";
import { quoteLabel } from "../src/ui/trade-quote-labels.ts";
import { orderLabel, type TradeOrderKey } from "../src/ui/trade-order-labels.ts";
import type { TradeQuoteKey } from "../src/ui/trade-quote-labels.ts";
import {
  company,
  fillOrder,
  noneInvoiced,
  party,
  product,
  savedOrder,
  tax,
} from "./trade-orders-fixtures.ts";
import {
  clearAiHandoffs,
  companiesOf,
  filledBar,
  json,
  setLanguage,
  stubFetch,
  writesOf,
} from "./support/ai-origin.ts";

// AI-10 AC6 (D870): an order or quote filled from the AI hand-off is saved with `aiFilled: true`
// only while that unsaved draft lasts; save, discard, a company switch or a reload end it.
type Key = TradeQuoteKey | TradeOrderKey;
const t = (key: Key) => quoteLabel("zh", key);
const field = (key: Key, lineId?: string) =>
  screen.getByLabelText<HTMLInputElement>(lineId ? `${t(key)} ${lineId}` : t(key));
const type = (key: Key, value: string, lineId?: string) =>
  fireEvent.change(field(key, lineId), { target: { value } });
const branch = { ...company, code: "BRANCH", name: "Branch" };
const line = {
  lineId: "L1",
  taxCode: "VAT",
  quantity: "10",
  unitPrice: "10",
  discountPercent: "0",
  taxableCharge: "0",
};
const customer = {
  ...party,
  code: "CUST",
  data: { ...party.data, role: "customer", apProfile: null, arProfile: "REC" },
} as TradeDto;
const goods = {
  ...product,
  code: "GOODS",
  data: { ...product.data, type: "service", expenseAccount: null, revenueAccount: "6000" },
} as TradeDto;
const savedQuote = {
  ...{ quoteId: "Q-1", party: "CUST", currency: "CNY", quoteDate: "2026-04-01" },
  ...{ validUntil: "2099-12-31", priceIncludesTax: false, rounding: "line", orderId: null },
  ...{ recordedAt: "2026-04-01T08:00:00.000Z", status: "open", commandHash: "c".repeat(64) },
  aiFilled: false,
  lines: [{ ...line, product: "GOODS", lineNo: 1, net: 10000, tax: 1300, gross: 11300 }],
};

type TradePage = {
  name: string;
  t: (key: TradeOrderKey) => string;
  hash: string;
  select: string;
  path: string;
  handoff: Extract<AiHandoff, { page: "tradeOrders" | "tradeQuotes" }>;
  number: [Key, string];
  master: Record<string, TradeDto>;
  saved: object;
  fill: () => Promise<void>;
};
const fillQuote = async () => {
  await screen.findByRole("form", { name: t("tord.entry") });
  type("tquo.quoteId", "Q-1");
  type("tquo.customer", "CUST");
  type("tquo.validUntil", "2099-12-31");
  for (const [key, value] of Object.entries({ product: "GOODS", taxCode: "VAT" }))
    type(`tord.${key}` as TradeOrderKey, value, "L1");
  type("tord.quantity", "10", "L1");
  type("tord.unitPrice", "10", "L1");
};
const pages: TradePage[] = [
  {
    name: "order",
    t: (key) => orderLabel("zh", key),
    hash: "/#/trade-orders",
    select: "tord-company",
    path: "/api/v1/trade/orders",
    handoff: {
      company: "DEFAULT",
      page: "tradeOrders",
      command: {
        ...{ company: "DEFAULT", side: "AP", party: "VENDOR", currency: "CNY" },
        ...{ orderDate: "2026-04-01", priceIncludesTax: false, rounding: "line" },
        lines: [{ ...line, product: "EXPENSE" }],
      },
    },
    number: ["tord.orderId", "PO-1"],
    master: { tradeParty: party, tradeProduct: product, taxCode: tax },
    saved: savedOrder,
    fill: fillOrder,
  },
  {
    name: "quote",
    t,
    hash: "/#/trade-quotes",
    select: "tquo-company",
    path: "/api/v1/trade/quotes",
    handoff: {
      company: "DEFAULT",
      page: "tradeQuotes",
      command: {
        ...{ company: "DEFAULT", party: "CUST", currency: "CNY", quoteDate: "2026-04-01" },
        ...{ validUntil: "2099-12-31", priceIncludesTax: false, rounding: "line" },
        lines: [{ ...line, product: "GOODS" }],
      },
    },
    number: ["tquo.quoteId", "Q-1"],
    master: { tradeParty: customer, tradeProduct: goods, taxCode: tax },
    saved: savedQuote,
    fill: fillQuote,
  },
];

/** Master data, an empty list, the business day and the saved document behind every write. */
function serve(page: TradePage) {
  return stubFetch(companiesOf(company, branch), (url, init) => {
    const path = url.split("?")[0] ?? "";
    const kind = /^\/api\/v1\/trade\/(\w+)\?/u.exec(url)?.[1] ?? "";
    if (kind in page.master) return json({ items: [page.master[kind]], nextCursor: null });
    if (path === "/api/v1/trade/business-day") return json({ businessDay: "2026-11-29" });
    if (path.endsWith("/invoicing")) return noneInvoiced(url, init);
    if (init?.method === "POST") return json(page.saved, 201);
    if (path === page.path) return json({ items: [], nextCursor: null });
    if (path.startsWith(page.path)) return json(page.saved);
    return undefined;
  });
}
async function renderFilled(page: TradePage) {
  const fetchMock = serve(page);
  act(() => offerAiHandoff(page.handoff));
  const view = render(<App />);
  await screen.findByText(filledBar);
  return { fetchMock, view };
}
/** Saves the form and waits until the entry is blank again. */
async function save(page: TradePage, fetchMock: ReturnType<typeof serve>, count: number) {
  fireEvent.click(screen.getByRole("button", { name: page.t("tord.save") }));
  await waitFor(() => expect(writesOf(fetchMock, page.path)).toHaveLength(count));
  await waitFor(() => expect(field(page.number[0]).value).toBe(""));
  return writesOf(fetchMock, page.path)[count - 1]?.body;
}

beforeEach(() => {
  setLanguage("zh");
  vi.spyOn(window, "confirm").mockReturnValue(true);
});
afterEach(() => {
  clearAiHandoffs();
  window.sessionStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe.each(pages)("$name AI origin (AC6)", (page) => {
  beforeEach(() => window.history.replaceState(null, "", page.hash));

  it("saves the numbered hand-off with aiFilled, and the next manual save without it", async () => {
    const { fetchMock } = await renderFilled(page);
    fireEvent.change(field(page.number[0]), { target: { value: page.number[1] } });
    const first = await save(page, fetchMock, 1);
    expect(first).toMatchObject({ ...page.handoff.command, aiFilled: true });
    expect(screen.queryByText(filledBar)).toBeNull();
    await page.fill();
    const second = await save(page, fetchMock, 2);
    expect(second).toMatchObject({ company: "DEFAULT" });
    expect(second).not.toHaveProperty("aiFilled");
  });

  it("writes nothing when the hand-off is discarded; the next draft saves without aiFilled", async () => {
    const { fetchMock } = await renderFilled(page);
    fireEvent.click(screen.getByRole("button", { name: page.t("tord.discard") }));
    await waitFor(() => expect(screen.queryByText(filledBar)).toBeNull());
    expect(writesOf(fetchMock)).toEqual([]);
    await page.fill();
    expect(await save(page, fetchMock, 1)).not.toHaveProperty("aiFilled");
  });

  it("drops the AI origin on a company switch", async () => {
    const { fetchMock } = await renderFilled(page);
    const picker = document.getElementById(page.select) as HTMLSelectElement;
    fireEvent.change(picker, { target: { value: "BRANCH" } });
    await waitFor(() => expect(screen.queryByText(filledBar)).toBeNull());
    await page.fill();
    const saved = await save(page, fetchMock, 1);
    expect(saved).toMatchObject({ company: "BRANCH" });
    expect(saved).not.toHaveProperty("aiFilled");
  });

  it("drops the hand-off on reload (D835): the next save has no aiFilled", async () => {
    const { fetchMock, view } = await renderFilled(page);
    view.unmount();
    render(<App />);
    await page.fill();
    expect(screen.queryByText(filledBar)).toBeNull();
    expect(await save(page, fetchMock, 1)).not.toHaveProperty("aiFilled");
  });
});
