// FAMA-58 (D1217): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦, what is
// sent, and when the answer is marked stale by the business key (the company and each shown
// field's validity and normalised value, n adding or removing rows), and async row i: clearing FV
// (`required`) closes an open panel. The other async events are in -races and -loading.
import { fa29Inputs } from "@erp/core/textbook";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { shareBasedPaymentZh as zh } from "../src/share-based-payment/share-based-payment-labels.ts";
import {
  answer,
  clearFairValue,
  collapse,
  expectReblocked,
  explain,
  input,
  issueOf,
  mendExercise,
  mendFairValue,
  moreLeave,
  open,
  openAndSend,
  overExercise,
  panel,
  sentBodies,
  stale,
  type,
  usable,
  years,
} from "./share-based-payment-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** FA-29 answered once by the default demo answer. */
async function answered() {
  const fetcher = await open("?sample=FA-29");
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  return fetcher;
}

describe("FAMA-58 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=FA-29");
    const head = screen.getByRole("heading", { name: zh["sbp.results"], level: 3 }).parentElement;
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(zh["sbp.incomplete"]);
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("M 127 hides the result, closes the open panel and blocks ✦ (D1273 ②)", async () => {
    await answered();
    overExercise();
    expect(issueOf("exercisedPersons")).toBe(zh["sbp.issue.exercisedOverVested"]);
    expect(years()).toEqual([]);
    expect(answer("演示解读")).toBeNull();
    expect(stale()).toBe("");
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expectReblocked();
    mendExercise();
    expect(usable()).toBe(true);
  });

  it("sends exactly the core's nine inputs: no sample, status, result or claims", async () => {
    const fetcher = await open("?sample=FA-29");
    await openAndSend(fetcher);
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "shareBasedPayment", input: fa29Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["FA-29", '"status"', '"claims"', '"result"', '"years"', '"totalExpense"'])
      expect(sent).not.toContain(text);
  });

  it("case a's leavers mark the answer stale and turn the reversal claim on", async () => {
    await answered();
    moreLeave();
    expect(stale()).toBe(zh["sbp.stale"]);
    expect(answer("演示解读")).toBeTruthy();
    expect(document.querySelector(".sbp-emphasis")?.textContent).toContain("冲减管理费用");
  });

  it("a′: FV 12 → 12.00 and G 150 → 0150 are the same valid values: not stale", async () => {
    await answered();
    type(input("fairValue"), "12");
    type(input("grantees"), "0150");
    expect(stale()).toBe("");
    type(input("fairValue"), "12.00");
    expect(stale()).toBe("");
    expect(years()).toHaveLength(4);
  });

  it("a′: FV 12.00 → 12.000 is the same number but invalid: the panel closes, result hidden", async () => {
    await answered();
    type(input("fairValue"), "12.000");
    expect(panel()).toBeNull();
    expect(stale()).toBe("");
    expect(issueOf("fairValue")).toBe(zh["sbp.issue.invalidAmount"]);
    expect(years()).toEqual([]);
    expect(explain().title).toBe(zh["sbp.fixFields"]);
  });

  it("n 3 → 2 marks the answer stale; back to 3 the blank rows close the panel until filled", async () => {
    await answered();
    type(input("vestingYears"), "2");
    expect(stale()).toBe(zh["sbp.stale"]);
    type(input("vestingYears"), "3");
    expect(panel()).toBeNull();
    expect(stale()).toBe("");
    expectReblocked(zh["sbp.incomplete"]);
    type(input("expected.1"), "22");
    type(input("left.2"), "24");
    expect(usable()).toBe(true);
  });

  it("loading FA-29 restores the answered input; collapsing drops the notice", async () => {
    await answered();
    moreLeave();
    expect(stale()).toBe(zh["sbp.stale"]);
    fireEvent.click(screen.getByRole("button", { name: zh["sbp.sample"] }));
    expect(stale()).toBe("");
    moreLeave();
    collapse();
    expect(stale()).toBe("");
  });

  it("i: clearing FV closes the open panel, keeps focus and blocks ✦ until mended", async () => {
    await answered();
    input("fairValue").focus();
    clearFairValue();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(input("fairValue"));
    expectReblocked(zh["sbp.incomplete"]);
    mendFairValue();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
  });
});
