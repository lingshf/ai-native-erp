// FAMA-20 review of #694 (D953): a row added before React runs the effects of the commit that
// showed the page must still take the focus on its label, however late those effects run.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { inventoryCostingZh as zh } from "../src/inventory/inventory-costing-labels.ts";
import { prefer, press, tabTo } from "./bank-reconciliation-support.ts";
import { serve } from "./cvp-stub.ts";
import { at, cell, movementRows } from "./inventory-costing-support.ts";

beforeEach(() => at("?sample=FA-8"));
afterEach(() => {
  cleanup();
  vi.doUnmock("../src/inventory/InventoryCosting.tsx");
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const ways = [
  ["keyboard Enter", "keyboard"],
  ["mouse", "mouse"],
] as const;
type Way = (typeof ways)[number][1];

function activate(way: Way, button: HTMLButtonElement) {
  if (way === "mouse") return fireEvent.click(button);
  tabTo(zh["costing.addRow"]);
  press("Enter");
}

/**
 * A loaded machine: every clock read of React's scheduler reports 10 ms more, so the scheduler
 * hands the thread back between committing a render and running that commit's effects.
 */
function slowScheduler() {
  const now = performance.now.bind(performance);
  let spent = 0;
  vi.spyOn(performance, "now").mockImplementation(() => {
    spent += 10;
    return now() + spent;
  });
}

/** Adds a row in the microtask the add button first appears, before that commit's effects. */
function addOnFirstUse(way: Way) {
  return new Promise<void>((resolve) => {
    const observer = new MutationObserver(() => {
      const button = screen.queryByRole<HTMLButtonElement>("button", {
        name: zh["costing.addRow"],
      });
      if (!button || button.disabled) return;
      observer.disconnect();
      activate(way, button);
      resolve();
    });
    observer.observe(document.body, { childList: true, subtree: true });
  });
}

/** A fresh App whose page chunk has not arrived yet; `arrive` delivers it in a task of its own. */
async function withPendingPage() {
  let arrive = () => {};
  const arrived = new Promise<void>((resolve) => (arrive = resolve));
  vi.resetModules();
  vi.doMock("../src/inventory/InventoryCosting.tsx", async (load) => {
    await arrived;
    return load();
  });
  return { App: (await import("../src/App.tsx")).App, arrive };
}

function openSample() {
  serve();
  prefer("zh", false, "red");
  slowScheduler();
}

/** FA-8 has four movements; the added fifth row's label holds the focus. */
async function expectFifthRowFocused() {
  await vi.waitFor(() => expect(movementRows()).toHaveLength(5));
  await vi.waitFor(() => expect(window.location.hash).toMatch(/^#\/inventory-costing/u));
  await vi.waitFor(() => expect(document.activeElement).toBe(cell(zh, 5, "label")));
}

describe("inventory costing: a new row keeps its focus against late effects (D953)", () => {
  it.each(ways)("focuses row 5 when %s adds before the first effects ran", async (_, way) => {
    openSample();
    const added = addOnFirstUse(way);
    render(<App />);
    await added;
    await expectFifthRowFocused();
  });

  it.each(ways)("focuses row 5 when %s adds before a late page's first effects", async (_, way) => {
    const late = await withPendingPage();
    openSample();
    const added = addOnFirstUse(way);
    render(<late.App />);
    await new Promise((resolve) => setTimeout(resolve));
    late.arrive();
    await added;
    await expectFifthRowFocused();
  });
});
