import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { preferenceStorageKey } from "../src/ui/index.ts";
import { type InventoryKey, inventoryText } from "../src/ui/inventory-labels.ts";
import { company, failure, response } from "./trade-orders-fixtures.ts";

const zh = inventoryText("zh");
const en = inventoryText("en");
const root = "/api/v1/trade/inventory";

const widget = {
  product: "WIDGET",
  name: "Fictional widget",
  quantityMicros: 6_000_000,
  valueMinor: 60000,
};
/** What the server holds for WIDGET; a test may change it between requests. */
let stock = widget;
const gadget = { product: "GADGET", name: "Fictional gadget", quantityMicros: 0, valueMinor: 0 };
const purchase = "00000000-0000-4000-8000-000000000001";
const sale = "00000000-0000-4000-8000-000000000002";
// The invoice rows keep the pre-INV-14 wire shape (no count keys); the count row is new.
const movementsOf = [
  {
    sequence: 1,
    kind: "receipt",
    accountingDate: "2026-06-01",
    documentId: purchase,
    side: "AP",
    externalNo: "P-1",
    quantityMicros: 10_000_000,
    costMinor: 100000,
    balanceQuantityMicros: 10_000_000,
    balanceValueMinor: 100000,
  },
  {
    sequence: 2,
    kind: "issue",
    accountingDate: "2026-06-03",
    documentId: sale,
    side: "AR",
    externalNo: "S-1",
    quantityMicros: -4_000_000,
    costMinor: -40000,
    balanceQuantityMicros: 6_000_000,
    balanceValueMinor: 60000,
  },
  {
    sequence: 3,
    kind: "count_shortage",
    accountingDate: "2026-06-04",
    documentId: null,
    side: null,
    externalNo: null,
    countId: "count-1",
    countNumber: "SC-000001",
    quantityMicros: -1_000_000,
    costMinor: -10000,
    balanceQuantityMicros: 5_000_000,
    balanceValueMinor: 50000,
  },
];
const layer = (sequence: number, receivedOn: string) => ({
  sequence,
  receivedOn,
  inventoryAccount: "1000",
  originalQuantityMicros: 3_000_000,
  originalCostMinor: 30000,
  remainingQuantityMicros: 3_000_000,
  remainingCostMinor: 30000,
});
const page = (items: unknown[], nextCursor: string | null = null) =>
  response({ items, nextCursor });

/** The inventory API as the page calls it; every requested URL is recorded. */
function serve() {
  const urls: URL[] = [];
  const answer = (url: URL) => {
    const path = url.pathname;
    if (path === "/api/v1/companies") return page([company]);
    if (path === root) {
      if (url.searchParams.get("prefix") === "WID") return page([stock]);
      return url.searchParams.get("cursor") ? page([stock]) : page([gadget], "GADGET");
    }
    if (path === `${root}/WIDGET`) return response(stock);
    if (path === `${root}/WIDGET/movements`) return page(movementsOf);
    if (path === `${root}/WIDGET/layers`)
      return page([layer(1, "2026-06-01"), layer(2, "2026-06-02")]);
    return failure(404, "NOT_FOUND", [{ path: "product", messageKey: "api.error.notFound" }]);
  };
  vi.stubGlobal("fetch", (input: string) => {
    const url = new URL(input, "http://localhost");
    urls.push(url);
    return Promise.resolve(answer(url));
  });
  return urls;
}

function prefer(language: "zh" | "en", teaching: boolean) {
  const theme = language === "zh" ? "red" : "green";
  window.localStorage.setItem(preferenceStorageKey, JSON.stringify({ language, theme, teaching }));
}

const address = () => new URLSearchParams(window.location.hash.split("?")[1] ?? "");
const open = (to: string) => window.history.replaceState(null, "", `/#/inventory${to}`);
const listRow = async (product: string) =>
  screen.findByRole("button", { name: `${zh("inv.open")} ${product}` });
const loadMore = () => screen.getByRole("button", { name: /加载更多|Load more/u });
const dialog = () => screen.findByRole("dialog");

const dialogStub = {
  showModal: HTMLDialogElement.prototype.showModal,
  close: HTMLDialogElement.prototype.close,
};
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.open = false;
  };
});
afterAll(() => Object.assign(HTMLDialogElement.prototype, dialogStub));
beforeEach(() => {
  stock = widget;
  open("");
  prefer("zh", false);
});
afterEach(() => {
  window.history.replaceState(null, "", "/");
  window.localStorage.clear();
  vi.unstubAllGlobals();
});

describe("inventory list", () => {
  it("shows stock with average cost, loads more and refreshes", async () => {
    const urls = serve();
    render(<App />);
    const first = (await listRow("GADGET")).closest("tr") as HTMLElement;
    expect(within(first).getByText("—")).toBeTruthy();
    fireEvent.click(loadMore());
    const second = (await listRow("WIDGET")).closest("tr") as HTMLElement;
    expect(within(second).getByText("100.00")).toBeTruthy();
    expect(urls.some((url) => url.searchParams.get("cursor") === "GADGET")).toBe(true);
    const before = urls.length;
    fireEvent.click(screen.getByRole("button", { name: zh("inv.listRefresh") }));
    await waitFor(() => expect(urls.length).toBeGreaterThan(before));
  });

  it("formats a unit cost past the safe-integer range from safe inputs", async () => {
    stock = { ...widget, quantityMicros: 1, valueMinor: 10_000_000_000 };
    open("?product=WIDGET");
    serve();
    render(<App />);
    const detail = await dialog();
    expect(await within(detail).findByText("100,000,000,000,000.00")).toBeTruthy();
    expect(within(detail).getByText("0.000001")).toBeTruthy();
  });

  it("applies filters on Enter into the address and clears them", async () => {
    const urls = serve();
    render(<App />);
    await listRow("GADGET");
    fireEvent.change(screen.getByLabelText(zh("inv.filter.prefix")), {
      target: { value: " wid " },
    });
    fireEvent.change(screen.getByLabelText(zh("inv.filter.asOf")), {
      target: { value: "2026-06-04" },
    });
    fireEvent.submit(screen.getByRole("search"));
    await waitFor(() => expect(address().get("prefix")).toBe("WID"));
    expect(address().get("asOf")).toBe("2026-06-04");
    await listRow("WIDGET");
    expect(urls.at(-1)?.searchParams.get("asOf")).toBe("2026-06-04");
    expect(screen.getByText(zh("inv.listAsOf", { day: "2026-06-04" }))).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: zh("inv.filter.clear") }));
    await waitFor(() => expect(address().get("prefix")).toBeNull());
    expect(address().get("asOf")).toBeNull();
  });
});

describe("inventory detail", () => {
  it("opens from the row, shows ledger and layers, and gives focus back on Esc", async () => {
    serve();
    render(<App />);
    await listRow("GADGET");
    fireEvent.click(loadMore());
    const trigger = await listRow("WIDGET");
    fireEvent.click(trigger);
    const detail = await dialog();
    expect(address().get("product")).toBe("WIDGET");
    const link = await within(detail).findByRole("link", { name: "AR · S-1" });
    expect(link.getAttribute("href")).toBe(`#/trade-invoices?company=DEFAULT&invoice=${sale}`);
    expect(within(detail).getByText("-4")).toBeTruthy();
    const count = within(detail).getByText("SC-000001");
    expect(count.closest("a")?.getAttribute("href")).toBe(
      "#/inventory?company=DEFAULT&view=counts&count=count-1",
    );
    expect(
      within(count.closest("tr") as HTMLElement).getByText(zh("inv.kind.count_shortage")),
    ).toBeTruthy();
    expect(within(detail).getAllByText("2026-06-02").length).toBeGreaterThan(0);
    fireEvent.keyDown(detail, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(address().get("product")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it("refresh makes a reopened detail agree with the refreshed list", async () => {
    const urls = serve();
    render(<App />);
    await listRow("GADGET");
    fireEvent.click(loadMore());
    fireEvent.click(await listRow("WIDGET"));
    expect(await within(await dialog()).findByText("600.00")).toBeTruthy();
    fireEvent.keyDown(await dialog(), { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    stock = { ...widget, quantityMicros: 8_000_000, valueMinor: 80000 };
    fireEvent.click(screen.getByRole("button", { name: zh("inv.listRefresh") }));
    const row = (await listRow("WIDGET")).closest("tr") as HTMLElement;
    await within(row).findByText("800.00");
    const before = urls.length;
    fireEvent.click(await listRow("WIDGET"));
    expect(await within(await dialog()).findByText("800.00")).toBeTruthy();
    const reread = urls.slice(before).map((url) => url.pathname);
    for (const part of ["", "/movements", "/layers"])
      expect(reread).toContain(`${root}/WIDGET${part}`);
  });

  it("opens a deep link directly", async () => {
    open("?company=DEFAULT&product=WIDGET");
    serve();
    render(<App />);
    expect(
      within(await dialog()).getByRole("heading", {
        name: zh("inv.detail.title", { product: "WIDGET" }),
      }),
    ).toBeTruthy();
  });
});

describe("inventory address problems", () => {
  const cases: [string, InventoryKey][] = [
    ["?company=NOPE", "inv.deepLink.company"],
    ["?asOf=2026-02-30", "inv.filterLinkInvalid"],
    ["?prefix=bad%20code", "inv.filterLinkInvalid"],
    ["?product=bad%20code", "inv.deepLink.product"],
  ];
  it.each(cases)("%s is reported with %s", async (query, key) => {
    open(query);
    serve();
    render(<App />);
    expect(await screen.findByText(new RegExp(zh(key)))).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("an unknown company in a one-company book is recovered by choosing that company", async () => {
    open("?company=NOPE");
    serve();
    render(<App />);
    await screen.findByText(new RegExp(zh("inv.deepLink.company")));
    const select = screen.getByLabelText(zh("master.company")) as HTMLSelectElement;
    expect(select.value).toBe("");
    expect(select.options[0]?.textContent).toBe(zh("inv.company.choose"));
    expect(select.options[0]?.disabled).toBe(true);
    fireEvent.change(select, { target: { value: "DEFAULT" } });
    await waitFor(() => expect(address().get("company")).toBe("DEFAULT"));
    expect(await listRow("GADGET")).toBeTruthy();
  });

  it("a product that is not stock says so inside the dialog", async () => {
    open("?product=SERVICE");
    serve();
    render(<App />);
    expect(await within(await dialog()).findByText(zh("inv.detail.notFound"))).toBeTruthy();
  });

  it("a broken filter can be cleared from the warning", async () => {
    open("?asOf=nope");
    serve();
    render(<App />);
    const warning = (await screen.findByText(zh("inv.filterLinkInvalid"))).closest(
      "[role=status]",
    ) as HTMLElement;
    fireEvent.click(within(warning).getByRole("button", { name: zh("inv.filter.clear") }));
    await waitFor(() => expect(address().get("asOf")).toBeNull());
  });
});

describe("inventory language and teaching", () => {
  it("renders English and explains FIFO per layer only in teaching mode", async () => {
    prefer("en", true);
    open("?product=WIDGET");
    serve();
    const { unmount } = render(<App />);
    const detail = await dialog();
    expect(await within(detail).findByText(en("inv.layer.first"))).toBeTruthy();
    expect(within(detail).getByText(en("inv.layer.later", { n: 2, older: 1 }))).toBeTruthy();
    expect(within(detail).getByText(en("inv.layers"))).toBeTruthy();
    unmount();
    prefer("en", false);
    render(<App />);
    await within(await dialog()).findAllByText("1000", { selector: "td" });
    expect(screen.queryByText(en("inv.layer.first"))).toBeNull();
  });
});
