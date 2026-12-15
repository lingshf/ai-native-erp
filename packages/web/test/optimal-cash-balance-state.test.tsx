// FAMA-61 (D1233): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦, what is
// sent, and when the answer is marked stale by the business key (the company and each field's
// validity and normalised value), and async row i: closing an open panel after C0 is cleared
// (`required`), once by click and once by Esc. The other async events are in -races and -loading.
import { ma26Inputs } from "@erp/core/textbook";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { optimalCashBalanceZh as zh } from "../src/optimal-cash-balance/optimal-cash-balance-labels.ts";
import {
  answer,
  clearBalance,
  collapse,
  expectReblocked,
  explain,
  field,
  figures,
  halveBalance,
  issueOf,
  mendBalance,
  mendRate,
  open,
  openAndSend,
  panel,
  rangeIssue,
  sentBodies,
  stale,
  type,
  usable,
  zeroRate,
} from "./optimal-cash-balance-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** MA-26 answered once by the default demo answer. */
async function answered() {
  const fetcher = await open("?sample=MA-26");
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  return fetcher;
}

describe("FAMA-61 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=MA-26");
    const head = screen.getByRole("heading", { name: zh["ocb.title"], level: 3 }).parentElement;
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(zh["ocb.incomplete"]);
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("sends exactly the core's four inputs: no sample, status, result or claims", async () => {
    const fetcher = await open("?sample=MA-26");
    await openAndSend(fetcher);
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "optimalCashBalance", input: ma26Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["MA-26", '"status"', '"claims"', '"optimal"', '"delta"', '"balance"'])
      expect(sent).not.toContain(text);
  });

  it("K → 0 blocks a closed ✦ and hides the result; an open panel still collapses", async () => {
    await answered();
    zeroRate();
    expect(issueOf("opportunityRate")).toBe(rangeIssue("0.01", "100.00"));
    expect(figures()).toEqual([]);
    expect(answer("演示解读")).toBeTruthy();
    expect(stale()).toBe(zh["ocb.stale"]);
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expectReblocked();
    mendRate();
    expect(stale()).toBe("");
    expect(usable()).toBe(true);
  });

  it("C0 → 30,000.00 marks the answer stale and turns the claim to below", async () => {
    await answered();
    halveBalance();
    expect(stale()).toBe(zh["ocb.stale"]);
    expect(figures().at(3)?.at(-1)).toBe("4,500.00");
    expect(answer("演示解读")).toBeTruthy();
    type(field("currentBalance"), "100000");
    expect(stale()).toBe("");
  });

  it("loading MA-26 restores the answered input; collapsing drops the notice", async () => {
    await answered();
    halveBalance();
    expect(stale()).toBe(zh["ocb.stale"]);
    fireEvent.click(screen.getByRole("button", { name: zh["ocb.sample"] }));
    expect(stale()).toBe("");
    halveBalance();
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
    "i: closing the panel with %s after C0 is cleared blocks ✦ again until it is mended",
    async (_how, close) => {
      await answered();
      clearBalance();
      expect(usable()).toBe(true);
      close();
      expect(panel()).toBeNull();
      expect(document.activeElement).toBe(explain());
      expectReblocked(zh["ocb.incomplete"]);
      mendBalance();
      expect(usable()).toBe(true);
      fireEvent.click(explain());
      expect(panel()).toBeTruthy();
    },
  );
});
