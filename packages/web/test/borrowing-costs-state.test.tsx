// FAMA-50 (D1149): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦, what is
// sent, and when the answer is marked stale by the business key. The async events are in -races.
import { fa25Inputs } from "@erp/core/textbook";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { borrowingCostsZh as zh } from "../src/borrowing-costs/borrowing-costs-labels.ts";
import {
  answer,
  breakMonth,
  collapse,
  explain,
  field,
  issueOf,
  mendMonth,
  open,
  openAndSend,
  panel,
  removeButton,
  sentBodies,
  stale,
  toggleAbnormal,
  totalCapitalised,
  type,
} from "./borrowing-costs-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** FA-25 answered once by the default demo answer. */
async function answered() {
  const fetcher = await open("?sample=FA-25");
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  return fetcher;
}

describe("FAMA-50 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=FA-25");
    const head = screen.getByRole("heading", { name: zh["bc.results"], level: 3 }).parentElement;
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(explain().getAttribute("aria-disabled")).toBeNull();
  });

  it("an empty form blocks a closed ✦ with the reason; clicks open nothing", async () => {
    const fetcher = await open();
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["bc.incomplete"]);
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("a field error blocks a closed ✦ and hides the result; an open panel still collapses", async () => {
    await answered();
    breakMonth();
    expect(totalCapitalised()).toBeUndefined();
    expect(answer("演示解读")).toBeTruthy();
    expect(stale()).toBe(zh["bc.stale"]);
    expect(explain().getAttribute("aria-disabled")).toBeNull();
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["bc.fixFields"]);
  });

  it("sends exactly the core's input: no row keys, sample, status or result", async () => {
    const fetcher = await open("?sample=FA-25");
    await openAndSend(fetcher);
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "borrowingCosts", input: fa25Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["FA-25", '"id"', '"status"', '"claims"', '"totalCapitalised"'])
      expect(sent).not.toContain(text);
  });

  it("a blank interruption is sent as null", async () => {
    const fetcher = await open("?sample=FA-25");
    type(field("interruption.from"), "");
    type(field("interruption.to"), "");
    await openAndSend(fetcher);
    expect(sentBodies(fetcher)[0]?.scope).toMatchObject({ input: { interruption: null } });
  });

  it("a different valid input marks the answer stale; the same input in other digits does not", async () => {
    await answered();
    type(field("start"), "01");
    type(field("specific.principal"), "2000000");
    expect(stale()).toBe("");
    toggleAbnormal();
    expect(stale()).toBe(zh["bc.stale"]);
    expect(answer("演示解读")).toBeTruthy();
    toggleAbnormal();
    expect(stale()).toBe("");
  });

  it("an invalid input marks the answer stale; mending it clears the notice", async () => {
    await answered();
    breakMonth();
    expect(issueOf("expenditures.2.month")).toBe("须为 1 到 12 的整数。");
    expect(stale()).toBe(zh["bc.stale"]);
    mendMonth();
    expect(stale()).toBe("");
  });

  it("ending in August puts row 3 outside the period: stale, blocked once closed", async () => {
    await answered();
    type(field("end"), "8");
    expect(issueOf("expenditures.2.month")).toBe(zh["bc.issue.outside"]);
    expect(stale()).toBe(zh["bc.stale"]);
    collapse();
    expect(explain().title).toBe(zh["bc.fixFields"]);
    type(field("end"), "12");
    expect(explain().getAttribute("aria-disabled")).toBeNull();
  });

  it("removing a row is a change; loading FA-25 restores it; collapsing drops the notice", async () => {
    await answered();
    fireEvent.click(removeButton("expenditures", 3));
    expect(stale()).toBe(zh["bc.stale"]);
    fireEvent.click(screen.getByRole("button", { name: zh["bc.sample"] }));
    expect(stale()).toBe("");
    toggleAbnormal();
    collapse();
    expect(stale()).toBe("");
  });
});
