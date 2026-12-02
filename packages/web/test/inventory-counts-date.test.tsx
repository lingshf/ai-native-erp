import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { preferenceStorageKey } from "../src/ui/index.ts";
import { inventoryText } from "../src/ui/inventory-labels.ts";
import { company, response } from "./trade-orders-fixtures.ts";

const zh = inventoryText("zh");
const page = (items: unknown[]) => response({ items, nextCursor: null });
const row = (product: string, quantityMicros: number) => ({
  ...{ product, name: `Fictional ${product.toLowerCase()}`, quantityMicros },
  valueMinor: quantityMicros / 100,
});
type Pending = { asOf: string; product: string | null; answer: (body: unknown) => void };

/** Stock reads stay in flight until the test answers them; everything else answers at once. */
function serveDeferredStock(posts: unknown[] = []) {
  const pending: Pending[] = [];
  vi.stubGlobal("fetch", (input: string, init?: RequestInit) => {
    const url = new URL(input, "http://localhost");
    if (init?.method === "POST") posts.push(JSON.parse(String(init.body)));
    if (url.pathname === "/api/v1/companies") return Promise.resolve(page([company]));
    if (
      !url.pathname.startsWith("/api/v1/trade/inventory/") &&
      url.pathname !== "/api/v1/trade/inventory"
    )
      return Promise.resolve(page([]));
    const product = url.pathname.split("/")[5] ?? null;
    const asOf = url.searchParams.get("asOf") ?? "";
    return new Promise<Response>((resolve) =>
      pending.push({ asOf, product, answer: (body) => resolve(response(body)) }),
    );
  });
  /** Answers the oldest read for `asOf` (bulk unless `product` is given). */
  return async (asOf: string, body: unknown, product: string | null = null) => {
    const at = pending.findIndex((call) => call.asOf === asOf && call.product === product);
    expect(at, `a pending stock read for ${asOf}`).toBeGreaterThanOrEqual(0);
    const [call] = pending.splice(at, 1);
    await act(async () => call?.answer(body));
  };
}

const counted = (product: string) =>
  screen.getByLabelText<HTMLInputElement>(`${zh("inv.count.counted")} ${product}`);
const setDate = (day: string) =>
  fireEvent.change(screen.getByLabelText(zh("inv.count.countDate")), { target: { value: day } });
const submitButton = () =>
  screen.getByRole<HTMLButtonElement>("button", { name: zh("inv.count.submit") });
async function startEntry() {
  render(<App />);
  fireEvent.click(await screen.findByRole("button", { name: zh("inv.count.new") }));
  setDate("2026-06-01");
}

beforeEach(() => {
  window.history.replaceState(null, "", "/#/inventory?company=DEFAULT&view=counts");
  window.localStorage.setItem(
    preferenceStorageKey,
    JSON.stringify({ language: "zh", theme: "red", teaching: false }),
  );
});
afterEach(() => {
  window.history.replaceState(null, "", "/");
  window.localStorage.clear();
  window.sessionStorage.clear();
  vi.unstubAllGlobals();
});

describe("stock count book reference follows the count date", () => {
  it("discards a stock-on-hand answer for a date the draft has left", async () => {
    const answer = serveDeferredStock();
    await startEntry();
    fireEvent.click(screen.getByRole("button", { name: zh("inv.count.loadOnHand") }));
    setDate("2026-06-02");
    await answer("2026-06-01", { items: [row("BOLT", 6e6)], nextCursor: null });
    expect(screen.queryByLabelText(`${zh("inv.count.counted")} BOLT`)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: zh("inv.count.loadOnHand") }));
    await answer("2026-06-02", { items: [row("BOLT", 4e6)], nextCursor: null });
    fireEvent.change(counted("BOLT"), { target: { value: "5" } });
    expect(screen.getByText("+1")).toBeTruthy();
  });

  it("clears the books on a date change and shows the new date's once they arrive", async () => {
    const answer = serveDeferredStock();
    await startEntry();
    fireEvent.click(screen.getByRole("button", { name: zh("inv.count.loadOnHand") }));
    await answer("2026-06-01", { items: [row("BOLT", 6e6)], nextCursor: null });
    fireEvent.change(counted("BOLT"), { target: { value: "5" } });
    expect(screen.getByText("-1")).toBeTruthy();
    setDate("2026-06-02");
    setDate("2026-06-03");
    expect(screen.queryByText("-1")).toBeNull();
    const cost = screen.getByLabelText<HTMLInputElement>(`${zh("inv.count.surplusCost")} BOLT`);
    expect(cost.disabled).toBe(true);
    await answer("2026-06-03", { items: [row("BOLT", 4e6)], nextCursor: null });
    await answer("2026-06-02", { items: [row("BOLT", 9e6)], nextCursor: null });
    expect(screen.getByText("+1")).toBeTruthy();
    expect(counted("BOLT").value).toBe("5");
  });

  it("adds a product answered for an earlier date without its book", async () => {
    const answer = serveDeferredStock();
    await startEntry();
    fireEvent.change(screen.getByLabelText(zh("inv.product")), { target: { value: "nut" } });
    fireEvent.click(screen.getByRole("button", { name: zh("inv.count.add") }));
    setDate("2026-06-02");
    await answer("2026-06-01", row("NUT", 2e6), "NUT");
    fireEvent.change(counted("NUT"), { target: { value: "3" } });
    expect(screen.queryByText("+1")).toBeNull();
    expect(
      screen.getByLabelText<HTMLInputElement>(`${zh("inv.count.surplusCost")} NUT`).disabled,
    ).toBe(true);
    const posts: unknown[] = [];
    serveDeferredStock(posts);
    await act(async () => fireEvent.click(submitButton()));
    expect(posts).toEqual([]);
    expect(screen.getByRole("alert").textContent).toContain(zh("inv.count.fix", { line: 1 }));
  });

  it("holds submit while the books re-read and keeps the manual surplus cost", async () => {
    const posts: unknown[] = [];
    const answer = serveDeferredStock(posts);
    await startEntry();
    fireEvent.click(screen.getByRole("button", { name: zh("inv.count.loadOnHand") }));
    await answer("2026-06-01", { items: [row("BOLT", 4e6)], nextCursor: null });
    fireEvent.change(counted("BOLT"), { target: { value: "5" } });
    const cost = () =>
      screen.getByLabelText<HTMLInputElement>(`${zh("inv.count.surplusCost")} BOLT`);
    fireEvent.change(cost(), { target: { value: "2.5" } });
    setDate("2026-06-02");
    expect(submitButton().disabled).toBe(true);
    await act(async () => fireEvent.click(submitButton()));
    expect(posts).toEqual([]);
    await answer("2026-06-02", { items: [row("BOLT", 4e6)], nextCursor: null });
    expect(cost().value).toBe("2.5");
    fireEvent.click(submitButton());
    await vi.waitFor(() => expect(posts).toHaveLength(1));
    expect(posts).toMatchObject([
      { countDate: "2026-06-02", lines: [{ product: "BOLT", surplusCost: "2.5" }] },
    ]);
  });
});
