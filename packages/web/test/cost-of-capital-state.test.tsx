// FAMA-56 (D1195): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦, what is
// sent, and when the answer is marked stale by the business key (the company and each field's
// validity and normalised value), and async row i: closing an open panel after P0 is cleared
// (`required`), once by click and once by Esc. The other async events are in -races and -loading.
import { ma23Inputs } from "@erp/core/textbook";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { costOfCapitalZh as zh } from "../src/cost-of-capital/cost-of-capital-labels.ts";
import {
  answer,
  clearPrice,
  collapse,
  estimates,
  expectReblocked,
  explain,
  field,
  issueOf,
  lowerGrowth,
  marketBelowRiskFree,
  mendPrice,
  open,
  openAndSend,
  panel,
  sentBodies,
  stale,
  type,
  usable,
} from "./cost-of-capital-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** MA-23 answered once by the default demo answer. */
async function answered() {
  const fetcher = await open("?sample=MA-23");
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  return fetcher;
}

describe("FAMA-56 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=MA-23");
    const head = screen.getByRole("heading", { name: zh["coc.title"], level: 3 }).parentElement;
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(zh["coc.incomplete"]);
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("Rm below Rf blocks a closed ✦ and hides the result; an open panel still collapses", async () => {
    await answered();
    marketBelowRiskFree();
    expect(issueOf("marketReturn")).toBe(zh["coc.issue.belowRiskFree"]);
    expect(estimates()).toEqual([]);
    expect(answer("演示解读")).toBeTruthy();
    expect(stale()).toBe(zh["coc.stale"]);
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expectReblocked();
  });

  it("sends exactly the core's ten inputs: no sample, status, result or claims", async () => {
    const fetcher = await open("?sample=MA-23");
    await openAndSend(fetcher);
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "costOfCapital", input: ma23Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["MA-23", '"status"', '"claims"', '"result"', '"waccCapm"'])
      expect(sent).not.toContain(text);
  });

  it("a different valid input marks the answer stale; the same input in other digits does not", async () => {
    await answered();
    type(field("riskFree"), "3");
    type(field("taxRate"), "25.0");
    type(field("equityValue"), "06000000");
    expect(stale()).toBe("");
    lowerGrowth();
    expect(stale()).toBe(zh["coc.stale"]);
    expect(answer("演示解读")).toBeTruthy();
    type(field("growth"), "5");
    expect(stale()).toBe("");
  });

  it("an out-of-range β marks the answer stale; mending it clears the notice", async () => {
    await answered();
    type(field("beta"), "5.01");
    expect(stale()).toBe(zh["coc.stale"]);
    collapse();
    expect(explain().title).toBe(zh["coc.fixFields"]);
    type(field("beta"), "1.2");
    expect(stale()).toBe("");
    expect(usable()).toBe(true);
  });

  it("loading MA-23 restores the answered input; collapsing drops the notice", async () => {
    await answered();
    lowerGrowth();
    expect(stale()).toBe(zh["coc.stale"]);
    fireEvent.click(screen.getByRole("button", { name: zh["coc.sample"] }));
    expect(stale()).toBe("");
    lowerGrowth();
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
    "i: closing the panel with %s after P0 is cleared blocks ✦ again until it is mended",
    async (_how, close) => {
      await answered();
      clearPrice();
      expect(usable()).toBe(true);
      close();
      expect(panel()).toBeNull();
      expect(document.activeElement).toBe(explain());
      expectReblocked(zh["coc.incomplete"]);
      mendPrice();
      expect(usable()).toBe(true);
      fireEvent.click(explain());
      expect(panel()).toBeTruthy();
    },
  );
});
