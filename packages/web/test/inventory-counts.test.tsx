import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { preferenceStorageKey } from "../src/ui/index.ts";
import { inventoryText } from "../src/ui/inventory-labels.ts";
import { company, failure as httpFailure, response } from "./trade-orders-fixtures.ts";

const zh = inventoryText("zh");
const root = "/api/v1/trade/inventory-counts";
const uuid = "00000000-0000-4000-8000-000000000009";
const fingerprint = "a".repeat(64);
const summary = (countId: string, number: string, state: string) => ({
  ...{ company: "DEFAULT", countId, number, countDate: "2026-06-04", note: "" },
  ...{ commandHash: "h", recordedAt: "2026-06-04T09:00:00.000Z", state },
  ...{ lineCount: 2, differenceCount: 1, accountingDate: null },
});
const submitted = { ...summary("count-1", "SC-000001", "submitted"), events: [] };
const journalLine = (account: string, debit: number, credit: number) => ({
  ...{ account, debit, credit, dimensions: {}, dimensionOrigins: {}, role: "business" },
  ...{ suspense: null, historical: null, balancing: null, group: null },
});
const journal = {
  ...{ version: 1, company: "DEFAULT", currency: "CNY", scale: 2, draftId: uuid },
  ...{ draftRevision: 0, sourceRef: "INVENTORY-COUNT:count-1", date: "2026-06-05" },
  ...{ documentDate: "2026-06-05", taxDate: "2026-06-05", module: "TRADE", memo: "Count" },
  ...{ operation: "journal", originalId: null },
  journals: [
    {
      ...{ kind: "normal", role: "normal", debit: 1000, credit: 1000 },
      lines: [journalLine("6401", 1000, 0), journalLine("1405", 0, 1000)],
    },
  ],
};
const totals = { shortage: { lines: 1, costMinor: 600 }, surplus: { lines: 2, costMinor: 400 } };
const refusal = (params: Record<string, string>) =>
  response(
    {
      ...{ code: "INVALID_REQUEST", messageKey: "api.error.invalidInput", params },
      ...{ fieldErrors: [{ path: "lines", messageKey: "api.error.invalidInput" }] },
      ...{ requestId: uuid, retryable: false },
    },
    400,
  );
const page = (items: unknown[]) => response({ items, nextCursor: null });
const stock = (product: string, quantityMicros: number) => ({
  ...{ product, name: `Fictional ${product.toLowerCase()}`, quantityMicros },
  valueMinor: quantityMicros / 100,
});

type Call = { url: URL; method: string; body: Record<string, unknown> | null };
/** The count API as the page calls it; a test may replace any answer by path. */
function serve(overrides: Record<string, (call: Call) => Response> = {}) {
  const calls: Call[] = [];
  const answer = (call: Call) => {
    const path = call.url.pathname;
    if (overrides[path]) return overrides[path](call);
    if (path === "/api/v1/companies") return page([company]);
    if (path === "/api/v1/trade/inventory") return page([stock("BOLT", 6e6), stock("NUT", 2e6)]);
    if (path === root && call.method === "POST") return response(submitted, 201);
    if (path === root) return page([summary("count-1", "SC-000001", "submitted")]);
    if (path === `${root}/count-1`) return response(submitted);
    if (path === `${root}/count-1/lines`) return page([]);
    if (path === `${root}/count-1/approve/preview`)
      return response({ fingerprint, journal, summary: totals });
    if (path === `${root}/count-1/approve` || path === `${root}/count-1/reject`)
      return response({ ...submitted, state: path.endsWith("approve") ? "posted" : "rejected" });
    return httpFailure(404, "NOT_FOUND", []);
  };
  vi.stubGlobal("fetch", (input: string, init?: RequestInit) => {
    const body = typeof init?.body === "string" ? JSON.parse(init.body) : null;
    const call = { url: new URL(input, "http://localhost"), method: init?.method ?? "GET", body };
    calls.push(call);
    return Promise.resolve(answer(call));
  });
  return calls;
}

const posts = (calls: Call[], path: string) =>
  calls.filter((call) => call.method === "POST" && call.url.pathname === path);
const address = () => new URLSearchParams(window.location.hash.split("?")[1] ?? "");
const open = (query: string) =>
  window.history.replaceState(null, "", `/#/inventory?company=DEFAULT&view=counts${query}`);
const button = (name: string) => screen.findByRole("button", { name });
const preference = (teaching: boolean) => ({ language: "zh", theme: "red", teaching });
const prefer = (teaching: boolean) =>
  window.localStorage.setItem(preferenceStorageKey, JSON.stringify(preference(teaching)));

const { showModal, close } = HTMLDialogElement.prototype;
const dialogStub = { showModal, close };
beforeAll(() => {
  const setOpen = (open: boolean) =>
    function (this: HTMLDialogElement) {
      this.open = open;
    };
  Object.assign(HTMLDialogElement.prototype, { showModal: setOpen(true), close: setOpen(false) });
});
afterAll(() => Object.assign(HTMLDialogElement.prototype, dialogStub));
beforeEach(() => {
  open("");
  prefer(false);
});
afterEach(() => {
  window.history.replaceState(null, "", "/");
  window.localStorage.clear();
  window.sessionStorage.clear();
  vi.unstubAllGlobals();
});

describe("stock count tabs and list", () => {
  it("switches view in the address, swaps the teaching text and filters by status", async () => {
    prefer(true);
    const calls = serve();
    render(<App />);
    expect(await screen.findByText(zh("inv.count.teaching"))).toBeTruthy();
    expect(await button("SC-000001")).toBeTruthy();
    fireEvent.change(screen.getByLabelText(zh("tadj.status")), { target: { value: "posted" } });
    await waitFor(() =>
      expect(calls.some((call) => call.url.searchParams.get("status") === "posted")).toBe(true),
    );
    fireEvent.click(await button(zh("inv.tab.stock")));
    await waitFor(() => expect(address().get("view")).toBeNull());
    expect(await screen.findByText(zh("inv.teaching"))).toBeTruthy();
    expect(screen.queryByText(zh("inv.count.teaching"))).toBeNull();
  });

  it("names an unknown count and goes back to the list", async () => {
    open("&count=ghost");
    serve();
    render(<App />);
    expect(await screen.findByText(`${zh("inv.count.notFound")} · ghost`)).toBeTruthy();
    fireEvent.click(await button(zh("inv.count.back")));
    await waitFor(() => expect(address().get("count")).toBeNull());
    expect(await button("SC-000001")).toBeTruthy();
  });
});

describe("stock count entry", () => {
  it("loads stock on hand, moves on Enter, keeps the draft and submits", async () => {
    const calls = serve();
    const { unmount } = render(<App />);
    fireEvent.click(await button(zh("inv.count.new")));
    fireEvent.click(await button(zh("inv.count.loadOnHand")));
    const bolt = await screen.findByLabelText<HTMLInputElement>(`${zh("inv.count.counted")} BOLT`);
    const nut = screen.getByLabelText<HTMLInputElement>(`${zh("inv.count.counted")} NUT`);
    fireEvent.change(bolt, { target: { value: "5" } });
    expect(screen.getByText("-1")).toBeTruthy();
    fireEvent.keyDown(bolt, { key: "Enter" });
    expect(document.activeElement).toBe(nut);
    fireEvent.keyDown(nut, { key: "Enter", shiftKey: true });
    expect(document.activeElement).toBe(bolt);
    const cost = screen.getByLabelText<HTMLInputElement>(`${zh("inv.count.surplusCost")} NUT`);
    expect(cost.disabled).toBe(true);
    fireEvent.change(nut, { target: { value: "3" } });
    expect(screen.getByText("+1")).toBeTruthy();
    expect(cost.disabled).toBe(false);
    fireEvent.change(nut, { target: { value: "2.0000001" } });
    fireEvent.click(await button(zh("inv.count.submit")));
    expect(await screen.findByText(zh("inv.count.fix", { line: 2 }))).toBeTruthy();
    await waitFor(() => expect(document.activeElement).toBe(nut));
    expect(posts(calls, root)).toEqual([]);

    unmount();
    render(<App />);
    fireEvent.click(await button(zh("inv.count.new")));
    const restored = await screen.findByLabelText<HTMLInputElement>(
      `${zh("inv.count.counted")} NUT`,
    );
    expect(restored.value).toBe("2.0000001");
    fireEvent.change(restored, { target: { value: "2" } });
    fireEvent.click(await button(zh("inv.count.submit")));
    await waitFor(() => expect(address().get("count")).toBe("count-1"));
    const [submit] = posts(calls, root);
    expect(submit?.body).toMatchObject({
      company: "DEFAULT",
      lines: [
        { product: "BOLT", countedQuantity: "5" },
        { product: "NUT", countedQuantity: "2" },
      ],
    });
    expect(window.sessionStorage.length).toBe(0);
  });
});

describe("stock count approval and rejection", () => {
  it("keeps approve unavailable until the simulation is acknowledged, then posts the preview", async () => {
    open("&count=count-1");
    const calls = serve();
    render(<App />);
    fireEvent.click(await button(zh("inv.count.approve")));
    const dialog = await screen.findByRole("dialog");
    const confirm = within(dialog).getByRole("button", { name: zh("inv.count.confirmApprove") });
    expect(confirm.getAttribute("aria-disabled")).toBe("true");
    expect(confirm.getAttribute("aria-describedby")).toBe("count-banner");
    fireEvent.click(confirm);
    expect(posts(calls, `${root}/count-1/approve/preview`)).toEqual([]);
    fireEvent.click(within(dialog).getByLabelText(zh("inv.count.acknowledge")));
    expect(await within(dialog).findByText("6401")).toBeTruthy();
    const split = { shortage: 1, shortageCost: "6.00", surplus: 2, surplusCost: "4.00" };
    expect(within(dialog).getByText(zh("inv.count.summary", split)));
    await waitFor(() => expect(confirm.getAttribute("aria-disabled")).toBe("false"));
    fireEvent.click(confirm);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(posts(calls, `${root}/count-1/approve`)[0]?.body).toMatchObject({
      acknowledgeSimulated: true,
      fingerprint,
    });
  });

  it("needs a reason to reject", async () => {
    open("&count=count-1");
    const calls = serve();
    render(<App />);
    fireEvent.click(await button(zh("inv.count.reject")));
    const dialog = await screen.findByRole("dialog");
    const confirm = within(dialog).getByRole("button", { name: zh("inv.count.confirmReject") });
    fireEvent.change(within(dialog).getByLabelText(zh("inv.count.reason")), {
      target: { value: "   " },
    });
    fireEvent.click(confirm);
    expect(confirm.getAttribute("aria-disabled")).toBe("true");
    expect(posts(calls, `${root}/count-1/reject`)).toEqual([]);
    fireEvent.change(within(dialog).getByLabelText(zh("inv.count.reason")), {
      target: { value: "Recount bin 4" },
    });
    fireEvent.click(confirm);
    await waitFor(() => expect(posts(calls, `${root}/count-1/reject`)).toHaveLength(1));
  });

  it("links the later counts and invoices that block a cancel", async () => {
    open("&count=count-1");
    const posted = { ...submitted, state: "posted", accountingDate: "2026-06-05" };
    serve({
      [`${root}/count-1`]: () => response(posted),
      [`${root}/count-1/cancel/preview`]: () =>
        refusal({
          ...{ reason: "INVENTORY_CANCEL_ORDER", laterCounts: "count-2" },
          ...{ laterDocuments: uuid, laterCredits: "CR-1" },
        }),
    });
    render(<App />);
    fireEvent.click(await button(zh("inv.count.cancel")));
    const dialog = await screen.findByRole("dialog");
    expect(await within(dialog).findByText(zh("inv.issue.cancelOrder"))).toBeTruthy();
    const later = within(dialog).getByRole("link", { name: "count-2" });
    expect(later.getAttribute("href")).toBe(
      "#/inventory?company=DEFAULT&view=counts&count=count-2",
    );
    const invoice = within(dialog).getByRole("link", { name: uuid });
    expect(invoice.getAttribute("href")).toBe(`#/trade-invoices?company=DEFAULT&invoice=${uuid}`);
    expect(within(dialog).getByText("CR-1")).toBeTruthy();
  });
});
