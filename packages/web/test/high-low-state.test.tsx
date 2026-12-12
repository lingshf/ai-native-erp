// FAMA-51 (D1166): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦, what is
// sent, and when the answer is marked stale by the business key. The async events are in -races.
import { ma21Inputs } from "@erp/core/textbook";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { highLowZh as zh } from "../src/high-low/high-low-labels.ts";
import {
  answer,
  breakTie,
  collapse,
  explain,
  field,
  fixedCost,
  issueOf,
  mendTie,
  moveForecast,
  open,
  openAndSend,
  panel,
  removeButton,
  sentBodies,
  stale,
  type,
} from "./high-low-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** MA-21 answered once by the default demo answer. */
async function answered() {
  const fetcher = await open("?sample=MA-21");
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  return fetcher;
}

describe("FAMA-51 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=MA-21");
    const head = screen.getByRole("heading", { name: zh["hl.title"], level: 3 }).parentElement;
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(explain().getAttribute("aria-disabled")).toBeNull();
  });

  it("an empty form blocks a closed ✦ with the reason; clicks open nothing", async () => {
    const fetcher = await open();
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["hl.incomplete"]);
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("a tie blocks a closed ✦ and hides the result; an open panel still collapses", async () => {
    await answered();
    breakTie();
    expect(fixedCost()).toBeUndefined();
    expect(answer("演示解读")).toBeTruthy();
    expect(stale()).toBe(zh["hl.stale"]);
    expect(explain().getAttribute("aria-disabled")).toBeNull();
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["hl.fixFields"]);
  });

  it("sends exactly the core's input: no row keys, sample, status or result", async () => {
    const fetcher = await open("?sample=MA-21");
    await openAndSend(fetcher);
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "highLow", input: ma21Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["MA-21", '"id"', '"status"', '"claims"', '"fixedCost"'])
      expect(sent).not.toContain(text);
  });

  it("a blank forecast is sent as null", async () => {
    const fetcher = await open("?sample=MA-21");
    type(field("forecast"), "");
    await openAndSend(fetcher);
    expect(sentBodies(fetcher)[0]?.scope).toMatchObject({ input: { forecast: null } });
  });

  it("a different valid input marks the answer stale; the same input in other digits does not", async () => {
    await answered();
    type(field("rows.0.activity"), "04000");
    type(field("rows.0.cost"), "15000");
    type(field("forecast"), "6500.0");
    expect(issueOf("forecast")).toBe(zh["hl.issue.whole"]);
    type(field("forecast"), "06500");
    expect(stale()).toBe("");
    moveForecast();
    expect(stale()).toBe(zh["hl.stale"]);
    expect(answer("演示解读")).toBeTruthy();
    type(field("forecast"), "6500");
    expect(stale()).toBe("");
  });

  it("an invalid cost marks the answer stale; mending it clears the notice", async () => {
    await answered();
    type(field("rows.1.cost"), "1.234");
    expect(issueOf("rows.1.cost")).toBe(zh["hl.issue.amount"]);
    expect(stale()).toBe(zh["hl.stale"]);
    collapse();
    expect(explain().title).toBe(zh["hl.fixFields"]);
    type(field("rows.1.cost"), "17800.00");
    expect(explain().getAttribute("aria-disabled")).toBeNull();
  });

  it("a tie marks the answer stale; ending it clears the notice", async () => {
    await answered();
    breakTie();
    expect(stale()).toBe(zh["hl.stale"]);
    mendTie();
    expect(stale()).toBe("");
  });

  it("removing a period is a change; loading MA-21 restores it; collapsing drops the notice", async () => {
    await answered();
    fireEvent.click(removeButton(6));
    expect(stale()).toBe(zh["hl.stale"]);
    fireEvent.click(screen.getByRole("button", { name: zh["hl.sample"] }));
    expect(stale()).toBe("");
    moveForecast();
    collapse();
    expect(stale()).toBe("");
  });
});
