// FAMA-57 (D1213): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦, what is
// sent, and when the answer is marked stale by the business key (the company and each field's
// validity and normalised value), and async row i: NI cleared (`required`) closes an open panel
// (D1273 ②). The other async events are in -races and -loading.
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
    const head = screen.getByRole("heading", { name: zh["eva.results"], level: 3 }).parentElement;
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(zh["eva.incomplete"]);
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("C → 100,000,000.00 hides the result, closes the open panel and blocks ✦ (D1273 ②)", async () => {
    await answered();
    capitalNotPositive();
    expect(issueOf("construction")).toBe(zh["eva.issue.capitalNotPositive"]);
    expect(figures()).toEqual([]);
    expect(answer("演示解读")).toBeNull();
    expect(stale()).toBe("");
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

  it("T → 50.01 (out of range) closes the panel and hides the answer; mending it unblocks ✦", async () => {
    await answered();
    type(field("taxRate"), "50.01");
    expect(panel()).toBeNull();
    expect(answer("演示解读")).toBeNull();
    expect(stale()).toBe("");
    expect(explain().title).toBe(zh["eva.fixFields"]);
    type(field("taxRate"), "25.00");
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

  it("i: NI cleared closes the open panel, keeps focus and blocks ✦ until mended", async () => {
    await answered();
    field("netProfit").focus();
    clearProfit();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(field("netProfit"));
    expectReblocked(zh["eva.incomplete"]);
    mendProfit();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
  });
});
