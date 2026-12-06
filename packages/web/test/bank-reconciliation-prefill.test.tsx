// FLAKE-15 (D951): the deep link `?sample=FA-6` against a user who adds a row as soon as the page
// lets them, by keyboard (Enter) and by mouse. The sample must be there from the first usable
// moment, and the focus must land on the row the user added, however late React runs its effects.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { bankReconciliationTables } from "@erp/core/contracts/bank-reconciliation";
import { App } from "../src/App.tsx";
import { bankReconciliationZh as zh } from "../src/bank/bank-reconciliation-labels.ts";
import { fa6Inputs } from "../src/bank/use-bank-reconciliation.ts";
import { at, input, prefer, press, tabTo } from "./bank-reconciliation-support.ts";
import { serve } from "./cvp-stub.ts";

beforeEach(() => at("?sample=FA-6"));
afterEach(() => {
  cleanup();
  vi.doUnmock("../src/bank/BankReconciliation.tsx");
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const add = "企业已付、银行未付：加一行";
const memo = (row: number) => `企业已付、银行未付 第 ${row} 笔：摘要`;
const ways = [
  ["keyboard Enter", "keyboard"],
  ["mouse", "mouse"],
] as const;
type Way = (typeof ways)[number][1];

function activate(way: Way, button: HTMLButtonElement) {
  if (way === "mouse") return fireEvent.click(button);
  tabTo(add);
  press("Enter");
}

/**
 * A loaded machine, as on the CI runner that failed: every clock read of React's scheduler reports
 * 10 ms more, so each 5 ms slice is spent at once and the scheduler hands the thread back between
 * committing a render and running that commit's effects, instead of doing both in one task.
 */
function slowScheduler() {
  const now = performance.now.bind(performance);
  let spent = 0;
  vi.spyOn(performance, "now").mockImplementation(() => {
    spent += 10;
    return now() + spent;
  });
}

/** Every input's value by its label, as the page shows it now. */
const snapshot = () =>
  new Map(
    screen
      .queryAllByRole("textbox")
      .map((field) => [field.getAttribute("aria-label"), (field as HTMLInputElement).value]),
  );

/**
 * Adds a row in the microtask the add button first works, before React has run the effects of the
 * commit that showed it; resolves with every input's value as it was at that first usable moment.
 */
function addOnFirstUse(way: Way) {
  return new Promise<ReturnType<typeof snapshot>>((resolve) => {
    const observer = new MutationObserver(() => {
      const button = screen.queryByRole<HTMLButtonElement>("button", { name: add });
      if (!button || button.disabled) return;
      observer.disconnect();
      const before = snapshot();
      activate(way, button);
      resolve(before);
    });
    observer.observe(document.body, { childList: true, subtree: true });
  });
}

/**
 * A fresh App whose bank page chunk has not arrived yet; `arrive` delivers it later, outside any
 * act, so the page mounts in a scheduler task of its own, as a chunk fetched over the network does.
 */
async function withPendingPage() {
  let arrive = () => {};
  const arrived = new Promise<void>((resolve) => (arrive = resolve));
  vi.resetModules();
  vi.doMock("../src/bank/BankReconciliation.tsx", async (load) => {
    await arrived;
    return load();
  });
  return { App: (await import("../src/App.tsx")).App, arrive };
}

/**
 * Resolves once the app's companies request has answered and React Query has told its readers,
 * which it does in a task of its own; until then that answer, not the page, would mount the page.
 */
async function companiesKnown() {
  const companies = () =>
    vi.mocked(fetch).mock.calls.findIndex(([path]) => String(path).startsWith("/api/v1/companies"));
  await vi.waitFor(() => expect(companies()).toBeGreaterThanOrEqual(0));
  await vi.mocked(fetch).mock.results[companies()]?.value;
  await new Promise((resolve) => setTimeout(resolve));
}

/** Both balances and every row of the four tables are FA-6's; `extra` blank rows follow its rows. */
function expectSample(values: ReturnType<typeof snapshot>, extra: number) {
  for (const balance of ["bookBalance", "bankBalance"] as const)
    expect(values.get(zh[`bankReconciliation.${balance}`])).toBe(fa6Inputs[balance]);
  for (const table of bankReconciliationTables) {
    const name = zh[`bankReconciliation.table.${table}`];
    const rows = [...fa6Inputs[table]];
    if (table === "outstandingPayments") rows.push(...Array(extra).fill({ memo: "", amount: "" }));
    const shown = [...values.keys()].filter((label) => label?.startsWith(`${name} 第 `));
    expect(shown).toHaveLength(rows.length * 2);
    rows.forEach((item, index) => {
      expect(values.get(`${name} 第 ${index + 1} 笔：摘要`)).toBe(item.memo);
      expect(values.get(`${name} 第 ${index + 1} 笔：金额`)).toBe(item.amount);
    });
  }
}

function openSample(slow: boolean) {
  serve();
  prefer("zh", false, "red");
  if (slow) slowScheduler();
}

const leftAddress = () =>
  vi.waitFor(() => expect(window.location.hash).toBe("#/bank-reconciliation"));

describe("bank reconciliation deep link against an early add (FLAKE-15)", () => {
  it.each(ways)("has FA-6 ready when add first works, then adds row 3 by %s", async (_, way) => {
    openSample(false);
    const added = addOnFirstUse(way);
    render(<App />);
    expectSample(await added, 0);
    await leftAddress();
    expect(document.activeElement).toBe(input(memo(3)));
    expectSample(snapshot(), 1);
  });

  it.each(ways)("keeps both when %s adds before the first effects ran", async (_, way) => {
    openSample(true);
    const added = addOnFirstUse(way);
    render(<App />);
    expectSample(await added, 0);
    await leftAddress();
    expect(document.activeElement).toBe(input(memo(3)));
    expectSample(snapshot(), 1);
  });

  // D953 (#687 follow-up): the page's chunk came after the first render, and the add landed after the
  // commit that mounted the page but before its effects; the mount effect took the new row's focus.
  it.each(ways)("focuses row 3 when %s adds before a late page's first effects", async (_, way) => {
    const late = await withPendingPage();
    openSample(true);
    const added = addOnFirstUse(way);
    render(<late.App />);
    await companiesKnown();
    late.arrive();
    expectSample(await added, 0);
    await leftAddress();
    expect(document.activeElement).toBe(input(memo(3)));
    expectSample(snapshot(), 1);
  });

  it.each(ways)("focuses row 3 when %s adds while effects are pending", async (_, way) => {
    openSample(true);
    render(<App />);
    await screen.findByRole("table", { name: zh["bankReconciliation.bookSide"] });
    activate(way, screen.getByRole("button", { name: add }));
    expect(document.activeElement).toBe(input(memo(3)));
    expect(input(memo(3)).value).toBe("");
    await leftAddress();
    expectSample(snapshot(), 1);
  });
});
