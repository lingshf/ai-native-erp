// FAMA-52 (D1173): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦, what is
// sent, and when the answer is marked stale by the business key (the company and the four inputs
// in cents and whole years). The async events are in -races and -loading.
import { fa26Inputs } from "@erp/core/textbook";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { governmentGrantZh as zh } from "../src/government-grant/government-grant-labels.ts";
import {
  answer,
  collapse,
  explain,
  field,
  issueOf,
  mendGrant,
  open,
  openAndSend,
  overGrant,
  panel,
  sentBodies,
  shorten,
  stale,
  type,
  usable,
  yearCount,
} from "./government-grant-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** FA-26 answered once by the default demo answer. */
async function answered() {
  const fetcher = await open("?sample=FA-26");
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  return fetcher;
}

describe("FAMA-52 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=FA-26");
    const head = screen.getByRole("heading", { name: zh["gg.title"], level: 3 }).parentElement;
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason; clicks open nothing", async () => {
    const fetcher = await open();
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["gg.incomplete"]);
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("grant_exceeds blocks a closed ✦ and hides the result; an open panel still collapses", async () => {
    await answered();
    overGrant();
    expect(issueOf("grant")).toBe(zh["gg.issue.exceeds"]);
    expect(yearCount()).toBe(0);
    expect(answer("演示解读")).toBeTruthy();
    expect(stale()).toBe(zh["gg.stale"]);
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["gg.fixFields"]);
  });

  it("sends exactly the core's four inputs: no sample, status, year table or claims", async () => {
    const fetcher = await open("?sample=FA-26");
    await openAndSend(fetcher);
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "governmentGrant", input: fa26Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["FA-26", '"status"', '"claims"', '"schedule"', '"grossNet"'])
      expect(sent).not.toContain(text);
  });

  it("a different valid input marks the answer stale; the same input in other digits does not", async () => {
    await answered();
    type(field("cost"), "1200000");
    type(field("residual"), "0.00");
    type(field("life"), "10");
    type(field("grant"), "600000.0");
    expect(stale()).toBe("");
    shorten();
    expect(stale()).toBe(zh["gg.stale"]);
    expect(answer("演示解读")).toBeTruthy();
    type(field("life"), "10");
    expect(stale()).toBe("");
  });

  // Team Leader ruling (#940): stale iff a field's validity or its normalised value changes.
  it.each([
    ["life", "10.00", zh["gg.stale"]],
    ["residual", "-0.00", ""],
    ["cost", "01200000.00", zh["gg.stale"]],
  ] as const)("after FA-26's answer, %s → %s shows the notice %j", async (name, text, notice) => {
    await answered();
    type(field(name), text);
    expect(stale()).toBe(notice);
    expect(answer("演示解读")).toBeTruthy();
  });

  it("an invalid cost marks the answer stale; mending it clears the notice", async () => {
    await answered();
    type(field("cost"), "1.234");
    expect(issueOf("cost")).toBe(zh["gg.issue.amount"]);
    expect(stale()).toBe(zh["gg.stale"]);
    collapse();
    expect(explain().title).toBe(zh["gg.fixFields"]);
    type(field("cost"), "1200000.00");
    expect(stale()).toBe("");
    expect(usable()).toBe(true);
  });

  it("grant_exceeds marks the answer stale; mending it clears the notice", async () => {
    await answered();
    overGrant();
    expect(stale()).toBe(zh["gg.stale"]);
    mendGrant();
    expect(stale()).toBe("");
  });

  it("loading FA-26 restores the answered input; collapsing drops the notice", async () => {
    await answered();
    shorten();
    expect(stale()).toBe(zh["gg.stale"]);
    fireEvent.click(screen.getByRole("button", { name: zh["gg.sample"] }));
    expect(stale()).toBe("");
    shorten();
    collapse();
    expect(stale()).toBe("");
  });
});
