// FAMA-54 (D1183): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦, what is
// sent, and when the answer is marked stale by the business key (the company and each field's
// validity and normalised value), and async row i: `years_exceed_life` closing an
// open panel. The other async events are in -races and -loading.
import { fa27Inputs } from "@erp/core/textbook";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { investmentPropertyZh as zh } from "../src/investment-property/investment-property-labels.ts";
import {
  answer,
  collapse,
  expectReblocked,
  explain,
  fairValue,
  field,
  issueOf,
  lowerEnd,
  mendLife,
  open,
  openAndSend,
  panel,
  sentBodies,
  shortLife,
  stale,
  type,
  usable,
  yearCount,
} from "./investment-property-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** FA-27 answered once by the default demo answer. */
async function answered() {
  const fetcher = await open("?sample=FA-27");
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  return fetcher;
}

describe("FAMA-54 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=FA-27");
    const head = screen.getByRole("heading", { name: zh["ip.results"], level: 3 }).parentElement;
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason; clicks open nothing", async () => {
    const fetcher = await open();
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["ip.incomplete"]);
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("years_exceed_life hides the result, closes the open panel and blocks ✦ (D1273 ②)", async () => {
    await answered();
    shortLife();
    expect(issueOf("years")).toBe(zh["ip.issue.exceedsLife"]);
    expect(yearCount()).toBe(0);
    expect(answer("演示解读")).toBeNull();
    expect(stale()).toBe("");
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["ip.fixFields"]);
  });

  it("sends exactly the core's four inputs: no m, sample, status, year table or claims", async () => {
    const fetcher = await open("?sample=FA-27");
    await openAndSend(fetcher);
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "investmentProperty", input: fa27Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["FA-27", '"years"', '"status"', '"claims"', '"schedule"', '"cumulative"'])
      expect(sent).not.toContain(text);
  });

  it("a different valid input marks the answer stale; the same input in other digits does not", async () => {
    await answered();
    type(field("cost"), "010000000.00");
    type(field("residual"), "0.00");
    type(field("life"), "020");
    type(field("years"), "03");
    type(fairValue(1), "10600000.0");
    expect(stale()).toBe("");
    lowerEnd();
    expect(stale()).toBe(zh["ip.stale"]);
    expect(answer("演示解读")).toBeTruthy();
    type(fairValue(3), "11200000");
    expect(stale()).toBe("");
  });

  it("an invalid fair value closes the panel and hides the answer; mending it unblocks ✦", async () => {
    await answered();
    type(fairValue(1), "1.234");
    expect(issueOf("fairValues.0")).toBe(zh["ip.issue.amount"]);
    expect(panel()).toBeNull();
    expect(answer("演示解读")).toBeNull();
    expect(stale()).toBe("");
    expect(explain().title).toBe(zh["ip.fixFields"]);
    type(fairValue(1), "10600000.00");
    expect(usable()).toBe(true);
  });

  it("years_exceed_life closes the panel and hides the answer; mending it unblocks ✦", async () => {
    await answered();
    shortLife();
    expect(panel()).toBeNull();
    expect(answer("演示解读")).toBeNull();
    expect(stale()).toBe("");
    mendLife();
    expect(usable()).toBe(true);
  });

  it("loading FA-27 restores the answered input; collapsing drops the notice", async () => {
    await answered();
    lowerEnd();
    expect(stale()).toBe(zh["ip.stale"]);
    fireEvent.click(screen.getByRole("button", { name: zh["ip.sample"] }));
    expect(stale()).toBe("");
    lowerEnd();
    collapse();
    expect(stale()).toBe("");
  });

  it("i: years_exceed_life closes the open panel, keeps focus and blocks ✦ until mended", async () => {
    await answered();
    field("life").focus();
    shortLife();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(field("life"));
    expectReblocked();
    mendLife();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
  });
});
