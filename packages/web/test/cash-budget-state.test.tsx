// FAMA-47 (D1136): the ✦ state table (task "入口与提示的状态转换"): what blocks ✦, what is sent, and
// when the answer is marked stale. The async events are in the -races file.
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cashBudgetZh as zh } from "../src/management/cash-budget-labels.ts";
import {
  answer,
  breakUnit,
  collapse,
  budget,
  raiseMinimum,
  explain,
  field,
  mendUnit,
  open,
  openAndSend,
  panel,
  restoreMinimum,
  sentBodies,
  stale,
  type,
} from "./cash-budget-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** MA-19 answered once by the default demo answer. */
async function answered() {
  const fetcher = await open("?sample=MA-19");
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  return fetcher;
}

describe("FAMA-47 ✦ state table", () => {
  it("✦ sits beside the cash budget heading with its own accessible name", async () => {
    await open("?sample=MA-19");
    const head = screen.getByRole("heading", { name: zh["cash.results"] }).parentElement;
    expect(head?.contains(explain())).toBe(true);
    expect(explain().getAttribute("aria-disabled")).toBeNull();
  });

  it("an incomplete form blocks a closed ✦ with the reason; clicks open nothing", async () => {
    const fetcher = await open();
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["cash.incomplete"]);
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("a field error hides the result, closes the open panel and blocks ✦ (D1273 ②)", async () => {
    await answered();
    breakUnit();
    expect(budget()).toBeNull();
    expect(answer("演示解读")).toBeNull();
    expect(stale()).toBe("");
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["cash.fixFields"]);
  });

  it("sends the current input as the core reads it: trimmed, no company, no page status", async () => {
    const fetcher = await open("?sample=MA-19");
    type(field("sales", 1), " 600000 ");
    await openAndSend(fetcher);
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({
      kind: "cashBudget",
      input: {
        sales: ["400000.00", "600000", "500000.00", "700000.00"],
        collectRate: "60",
        openingReceivables: "120000.00",
        purchaseRate: "50",
        payRate: "50",
        openingPayables: "90000.00",
        otherExpenses: ["150000.00", "150000.00", "150000.00", "150000.00"],
        capitalSpending: ["0.00", "300000.00", "0.00", "0.00"],
        dividends: ["0.00", "0.00", "0.00", "60000.00"],
        openingCash: "50000.00",
        minimumCash: "40000.00",
        borrowUnit: "10000.00",
        interestRate: "1",
      },
    });
    const sent = JSON.stringify(body);
    for (const name of ["MA-19", '"status"', '"display"', '"quarters"'])
      expect(sent).not.toContain(name);
  });

  it("a different valid input keeps the notice; the same input in other digits clears it", async () => {
    await answered();
    type(field("minimumCash"), "40000");
    expect(stale()).toBe("");
    raiseMinimum();
    expect(stale()).toBe(zh["cash.stale"]);
    expect(answer("演示解读")).toBeTruthy();
    restoreMinimum();
    expect(stale()).toBe("");
  });

  it("an invalid input closes the panel and hides the answer; mending it unblocks ✦", async () => {
    await answered();
    breakUnit();
    expect(panel()).toBeNull();
    expect(answer("演示解读")).toBeNull();
    expect(stale()).toBe("");
    mendUnit();
    expect(explain().getAttribute("aria-disabled")).toBeNull();
  });

  it("loading MA-19 counts as changing the input; collapsing drops the notice", async () => {
    const fetcher = await open("?sample=MA-19");
    raiseMinimum();
    await openAndSend(fetcher);
    await screen.findByText("演示解读");
    fireEvent.click(screen.getByRole("button", { name: zh["cash.sample"] }));
    expect(field("minimumCash").value).toBe("40000.00");
    expect(stale()).toBe(zh["cash.stale"]);
    collapse();
    expect(stale()).toBe("");
  });
});
