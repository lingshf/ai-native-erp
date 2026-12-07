import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { AiHandoff } from "../src/ai-handoff.ts";
import { preferenceStorageKey } from "../src/ui/index.ts";
import { inventoryText } from "../src/ui/inventory-labels.ts";
import { company, response } from "./trade-orders-fixtures.ts";

// AI-11 (D881): the counts page takes the command bar hand-off as a new draft, reads its names and
// books for the count date, shows the "filled by AI" bar and guards leaving; a saved draft is
// replaced only after a confirm, and a cancel keeps it.
const zh = inventoryText("zh");
const filledBar = "✦ 这些内容由 AI 填写，请核对后保存";
const savedKey = "erp.inventoryCount.v1.DEFAULT";
const handoff: AiHandoff = {
  company: "DEFAULT",
  page: "inventoryCounts",
  countDate: "2026-01-31",
  lines: [{ product: "P", countedQuantity: "8" }],
};

function serveStock(asOfs: string[], gate = () => Promise.resolve()) {
  vi.stubGlobal("fetch", (input: string) => {
    const url = new URL(input, "http://localhost");
    if (url.pathname === "/api/v1/companies")
      return Promise.resolve(response({ items: [company], nextCursor: null }));
    if (url.pathname === "/api/v1/trade/inventory") {
      asOfs.push(url.searchParams.get("asOf") ?? "");
      const row = { product: "P", name: "Fictional pump", quantityMicros: 10e6, valueMinor: 100 };
      return gate().then(() => response({ items: [row], nextCursor: null }));
    }
    return Promise.resolve(response({ items: [], nextCursor: null }));
  });
}

// Imported per test: once watchFillLoads() has reset the modules, the pages an App loads read the
// hand-off module of the current graph, so App and offerAiHandoff must come from it too.
let App: typeof import("../src/App.tsx").App;
let offerAiHandoff: typeof import("../src/ai-handoff.ts").offerAiHandoff;
async function importApp() {
  ({ App } = await import("../src/App.tsx"));
  ({ offerAiHandoff } = await import("../src/ai-handoff.ts"));
}

/**
 * D971: counts the loads of the AI fill chunk through a factory registered for this test alone.
 * vi.doMock drops any earlier result for the chunk, and vi.resetModules() re-evaluates the page,
 * whose lazy() keeps a chunk it once loaded, so any load from the App imported here calls it.
 */
async function watchFillLoads() {
  const loads = { count: 0 };
  vi.resetModules();
  vi.doMock("../src/inventory/counts/count-ai-fill.tsx", async (load) => {
    loads.count += 1;
    return load();
  });
  await importApp();
  return loads;
}

const counted = () => screen.getByLabelText<HTMLInputElement>(`${zh("inv.count.counted")} P`);

beforeEach(async () => {
  await importApp();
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
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("does not load the AI fill chunk for a plain visit to the counts", async () => {
  serveStock([]);
  const loads = await watchFillLoads();
  render(<App />);
  await screen.findByRole("button", { name: zh("inv.count.new") });
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(loads.count).toBe(0);
});

it("fills a new count draft with its book and name, then guards leaving", async () => {
  const asOfs: string[] = [];
  serveStock(asOfs);
  const loads = await watchFillLoads();
  offerAiHandoff(handoff);
  render(<App />);
  expect((await screen.findByText(filledBar)).textContent).toBe(filledBar);
  expect(loads.count).toBe(1);
  expect(counted().value).toBe("8");
  expect(screen.getByLabelText<HTMLInputElement>(zh("inv.count.countDate")).value).toBe(
    "2026-01-31",
  );
  await vi.waitFor(() => expect(screen.getByText("Fictional pump")).toBeTruthy());
  expect(asOfs).toContain("2026-01-31");
  expect(screen.getByText("-2")).toBeTruthy();
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  const link = document.createElement("a");
  link.href = "#/journals";
  document.body.append(link);
  act(() => link.click());
  expect(confirm).toHaveBeenCalledTimes(1);
  expect(counted().value).toBe("8");
  link.remove();
});

it("asks before replacing a saved draft and keeps it on cancel", async () => {
  serveStock([]);
  const saved = {
    countId: crypto.randomUUID(),
    countDate: "2026-01-15",
    note: "mine",
    lines: [{ product: "P", name: "Fictional pump", book: 10e6, counted: "9", surplusCost: "" }],
  };
  window.sessionStorage.setItem(savedKey, JSON.stringify(saved));
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  render(<App />);
  await screen.findByRole("button", { name: zh("inv.count.new") });
  act(() => offerAiHandoff(handoff));
  await vi.waitFor(() => expect(confirm).toHaveBeenCalledTimes(1));
  expect(confirm).toHaveBeenCalledWith("用 AI 候选替换当前盘点草稿？");
  expect(screen.queryByText(filledBar)).toBeNull();
  expect(JSON.parse(window.sessionStorage.getItem(savedKey) ?? "null")).toEqual(saved);
  fireEvent.click(screen.getByRole("button", { name: zh("inv.count.new") }));
  expect(counted().value).toBe("9");
});

it("asks again when a draft was entered while the books were read; a cancel keeps it", async () => {
  const asOfs: string[] = [];
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  serveStock(asOfs, () => held);
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  render(<App />);
  await screen.findByRole("button", { name: zh("inv.count.new") });
  act(() => offerAiHandoff(handoff));
  await vi.waitFor(() => expect(asOfs).toContain("2026-01-31"));
  fireEvent.click(screen.getByRole("button", { name: zh("inv.count.new") }));
  const note = screen.getByLabelText<HTMLInputElement>(zh("inv.count.note"));
  fireEvent.change(note, { target: { value: "typed by hand" } });
  await act(async () => release());
  await vi.waitFor(() => expect(confirm).toHaveBeenCalledTimes(1));
  expect(confirm).toHaveBeenCalledWith("用 AI 候选替换当前盘点草稿？");
  expect(screen.getByLabelText<HTMLInputElement>(zh("inv.count.note")).value).toBe("typed by hand");
  expect(screen.queryByText(filledBar)).toBeNull();
  expect(screen.queryByLabelText(`${zh("inv.count.counted")} P`)).toBeNull();
});

it("asks before the stock tab leaves the AI-filled draft; a cancel stays, a confirm leaves", async () => {
  serveStock([]);
  offerAiHandoff(handoff);
  render(<App />);
  await screen.findByText(filledBar);
  await vi.waitFor(() => expect(screen.getByText("Fictional pump")).toBeTruthy());
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  const stockTab = screen.getByRole("button", { name: zh("inv.tab.stock") });
  fireEvent.click(stockTab);
  expect(confirm).toHaveBeenCalledTimes(1);
  expect(window.location.hash).toBe("#/inventory?company=DEFAULT&view=counts");
  expect(counted().value).toBe("8");
  confirm.mockReturnValue(true);
  fireEvent.click(stockTab);
  expect(confirm).toHaveBeenCalledTimes(2);
  await vi.waitFor(() => expect(window.location.hash).toBe("#/inventory?company=DEFAULT"));
});

it("keeps the AI bar and leave guard while a second hand-off waits and after it is cancelled", async () => {
  let gate = Promise.resolve();
  let release = () => {};
  serveStock([], () => gate);
  offerAiHandoff(handoff);
  render(<App />);
  await screen.findByText(filledBar);
  await vi.waitFor(() => expect(screen.getByText("Fictional pump")).toBeTruthy());
  gate = new Promise<void>((resolve) => (release = resolve));
  // Replace (yes), then the re-ask after the edit (no), then the stock tab's leave guard (no).
  const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(true).mockReturnValue(false);
  act(() => offerAiHandoff({ ...handoff, lines: [{ product: "P", countedQuantity: "7" }] }));
  await vi.waitFor(() => expect(confirm).toHaveBeenCalledTimes(1));
  expect(screen.getByText(filledBar)).toBeTruthy();
  fireEvent.change(counted(), { target: { value: "6" } });
  await act(async () => release());
  await vi.waitFor(() => expect(confirm).toHaveBeenCalledTimes(2));
  expect(counted().value).toBe("6");
  expect(screen.getByText(filledBar)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: zh("inv.tab.stock") }));
  expect(confirm).toHaveBeenCalledTimes(3);
  expect(window.location.hash).toBe("#/inventory?company=DEFAULT&view=counts");
});
