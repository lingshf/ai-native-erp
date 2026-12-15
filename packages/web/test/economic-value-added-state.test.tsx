// FAMA-57 (D1213): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦, what is
// sent, and when the answer is marked stale by the business key (the company and each field's
// validity and normalised value), and async row i: closing an open panel after NI is cleared
// (`required`), once by click and once by Esc. The other async events are in -races and -loading.
import { ma24Inputs } from "@erp/core/textbook";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { economicValueAddedZh as zh } from "../src/economic-value-added/economic-value-added-labels.ts";
import {
  answer,
  clearProfit,
  collapse,
  figures,
  expectReblocked,
  explain,
  field,
  issueOf,
  raiseRate,
  capitalNotPositive,
  mendProfit,
  open,
  openAndSend,
  panel,
  sentBodies,
  stale,
  type,
  usable,
} from "./economic-value-added-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** MA-24 answered once by the default demo answer. */
async function answered() {
  const fetcher = await open("?sample=MA-24");
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  return fetcher;
}

describe("FAMA-57 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=MA-24");
    const head = screen.getByRole("heading", { name: zh["eva.title"], level: 3 }).parentElement;
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(zh["eva.incomplete"]);
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("C → 100,000,000.00 blocks a closed ✦ and hides the result; an open panel still collapses", async () => {
    await answered();
    capitalNotPositive();
    expect(issueOf("construction")).toBe(zh["eva.issue.capitalNotPositive"]);
    expect(figures()).toEqual([]);
    expect(answer("演示解读")).toBeTruthy();
    expect(stale()).toBe(zh["eva.stale"]);
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expectReblocked();
  });

  it("sends exactly the core's eight inputs: no sample, status, result or claims", async () => {
    const fetcher = await open("?sample=MA-24");
    await openAndSend(fetcher);
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "economicValueAdded", input: ma24Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["MA-24", '"status"', '"claims"', '"result"', '"nopat"'])
      expect(sent).not.toContain(text);
  });

  it("a different valid input marks the answer stale; the same input in other digits does not", async () => {
    await answered();
    type(field("taxRate"), "25");
    type(field("equity"), "60000000");
    type(field("costRate"), "5.5");
    expect(stale()).toBe("");
    raiseRate();
    expect(stale()).toBe(zh["eva.stale"]);
    expect(answer("演示解读")).toBeTruthy();
    type(field("costRate"), "5.50");
    expect(stale()).toBe("");
  });

  it("T → 50.01 (out of range) marks the answer stale; mending it clears the notice", async () => {
    await answered();
    type(field("taxRate"), "50.01");
    expect(stale()).toBe(zh["eva.stale"]);
    collapse();
    expect(explain().title).toBe(zh["eva.fixFields"]);
    type(field("taxRate"), "25.00");
    expect(stale()).toBe("");
    expect(usable()).toBe(true);
  });

  it("loading MA-24 restores the answered input; collapsing drops the notice", async () => {
    await answered();
    raiseRate();
    expect(stale()).toBe(zh["eva.stale"]);
    fireEvent.click(screen.getByRole("button", { name: zh["eva.sample"] }));
    expect(stale()).toBe("");
    raiseRate();
    collapse();
    expect(stale()).toBe("");
  });

  it.each([
    ["Esc", () => fireEvent.keyDown(panel() as HTMLElement, { key: "Escape" })],
    // A real click focuses the button first; jsdom's click does not.
    [
      "✦",
      () => {
        explain().focus();
        fireEvent.click(explain());
      },
    ],
  ])(
    "i: closing the panel with %s after NI is cleared blocks ✦ again until it is mended",
    async (_how, close) => {
      await answered();
      clearProfit();
      expect(usable()).toBe(true);
      close();
      expect(panel()).toBeNull();
      expect(document.activeElement).toBe(explain());
      expectReblocked(zh["eva.incomplete"]);
      mendProfit();
      expect(usable()).toBe(true);
      fireEvent.click(explain());
      expect(panel()).toBeTruthy();
    },
  );
});
