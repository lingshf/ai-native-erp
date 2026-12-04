import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { type AiHandoff, offerAiHandoff } from "../src/ai-handoff.ts";
import { chooseParty, ids, mockApi, previewId, stored, tick } from "./support/settlement-ai.ts";

// AI-13 (D906) AC6: the settlement page takes the command bar hand-off as an unsaved draft under a
// new payment id and shows the "filled by AI" bar; nothing is previewed or saved. A draft with items
// is replaced only after a confirm, and a cancel keeps it.
const filledBar = "✦ 这些内容由 AI 填写，请核对后保存";
const day = "2026-01-31";
const handoff: AiHandoff = {
  company: "DEFAULT",
  page: "tradeSettlements",
  command: {
    ...{ company: "DEFAULT", side: "AP", party: "V1", currency: "CNY" },
    ...{ accountingDate: day, documentDate: day, taxDate: day },
    items: [
      { itemId: ids[0] ?? "", revision: 1, gross: 11300, takeDiscount: false },
      { itemId: ids[1] ?? "", revision: 1, gross: 2000, takeDiscount: false },
    ],
  },
};

// Must run first: the module stays cached once a hand-off has loaded it.
const fillLoads = vi.hoisted(() => ({ count: 0 }));
vi.mock("../src/trade-settlements/settlement-ai-fill.tsx", async (importOriginal) => {
  fillLoads.count += 1;
  return importOriginal();
});
const requested = () =>
  vi.mocked(fetch).mock.calls.map(([path]) => String(path).split("?")[0] ?? "");

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  window.history.replaceState(null, "", "/#/trade-settlements");
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  window.sessionStorage.clear();
  window.history.replaceState(null, "", "/");
});

it("does not load the AI fill chunk for a plain visit to the settlements", async () => {
  mockApi();
  render(<App />);
  await screen.findByText("INV-1");
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(fillLoads.count).toBe(0);
});

it("fills a draft under a new payment id and neither previews nor saves it", async () => {
  mockApi();
  offerAiHandoff(handoff);
  render(<App />);
  expect((await screen.findByText(filledBar)).textContent).toBe(filledBar);
  expect(fillLoads.count).toBe(1);
  const filled = stored();
  if (handoff.page !== "tradeSettlements") throw new Error("not a settlement hand-off");
  expect(filled).toMatchObject(handoff.command);
  expect(filled.paymentId).toMatch(
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u,
  );
  expect(filled.paymentId).not.toBe(previewId);
  expect(requested().filter((path) => path.startsWith("/api/v1/trade/settlements"))).toEqual([]);
});

it("asks before replacing a draft with items and keeps it on cancel", async () => {
  mockApi();
  render(<App />);
  await chooseParty();
  tick(0);
  const before = stored();
  expect(before.items).toHaveLength(1);
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  act(() => offerAiHandoff(handoff));
  await vi.waitFor(() => expect(confirm).toHaveBeenCalledTimes(1));
  expect(confirm).toHaveBeenCalledWith("用 AI 候选替换当前核销草稿？");
  expect(screen.queryByText(filledBar)).toBeNull();
  expect(stored()).toEqual(before);
});

it("replaces a draft with items once confirmed, under a new payment id", async () => {
  mockApi();
  render(<App />);
  await chooseParty();
  tick(0);
  const before = stored();
  vi.spyOn(window, "confirm").mockReturnValue(true);
  act(() => offerAiHandoff(handoff));
  await screen.findByText(filledBar);
  expect(stored().items).toHaveLength(2);
  expect(stored().paymentId).not.toBe(before.paymentId);
});
