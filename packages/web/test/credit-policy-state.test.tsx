// FAMA-60 (D1232): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦, what is
// sent, and when the answer is marked stale by the business key (the company and each field's
// validity and normalised value), and async row i: clearing the current plan's S (`required`)
// closes an open panel by itself (D1273 ②). The other async events are in -races and -loading.
import { ma25Inputs } from "@erp/core/textbook";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { creditPolicyZh as zh } from "../src/credit-policy/credit-policy-labels.ts";
import {
  answer,
  clearSales,
  collapse,
  expectReblocked,
  explain,
  field,
  figures,
  issueOf,
  mendSales,
  mendShare,
  open,
  openAndSend,
  panel,
  raiseCost,
  sentBodies,
  shareWithoutDiscount,
  stale,
  type,
  usable,
} from "./credit-policy-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** MA-25 answered once by the default demo answer. */
async function answered() {
  const fetcher = await open("?sample=MA-25");
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  return fetcher;
}

describe("FAMA-60 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=MA-25");
    const head = screen.getByRole("heading", { name: zh["cp.results"], level: 3 }).parentElement;
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(zh["cp.incomplete"]);
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("sends exactly the core's fourteen inputs: no sample, status, result or claims", async () => {
    const fetcher = await open("?sample=MA-25");
    await openAndSend(fetcher);
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "creditPolicy", input: ma25Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["MA-25", '"status"', '"claims"', '"result"', '"delta"', '"contribution"'])
      expect(sent).not.toContain(text);
  });

  it("p → 50 with no discount hides the result, closes the open panel and blocks ✦ (D1273 ②)", async () => {
    await answered();
    shareWithoutDiscount();
    expect(issueOf("current.discountShare")).toBe(zh["cp.issue.shareWithoutDiscount"]);
    expect(figures()).toEqual([]);
    expect(answer("演示解读")).toBeNull();
    expect(stale()).toBe("");
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expectReblocked();
    mendShare();
    expect(stale()).toBe("");
    expect(usable()).toBe(true);
  });

  it("C → 1,964,000.01 marks the answer stale and turns the claim to keep", async () => {
    await answered();
    raiseCost();
    expect(stale()).toBe(zh["cp.stale"]);
    expect(figures().at(-1)?.at(-1)).toBe("−0.01");
    expect(answer("演示解读")).toBeTruthy();
    type(field("proposed.collectionCost"), "300000");
    expect(stale()).toBe("");
  });

  it("loading MA-25 restores the answered input; collapsing drops the notice", async () => {
    await answered();
    raiseCost();
    expect(stale()).toBe(zh["cp.stale"]);
    fireEvent.click(screen.getByRole("button", { name: zh["cp.sample"] }));
    expect(stale()).toBe("");
    raiseCost();
    collapse();
    expect(stale()).toBe("");
  });

  it("i: clearing S closes the open panel, keeps focus and blocks ✦ until mended", async () => {
    await answered();
    field("current.sales").focus();
    clearSales();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(field("current.sales"));
    expectReblocked(zh["cp.incomplete"]);
    mendSales();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
  });
});
