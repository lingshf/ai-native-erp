// FAMA-55 (D1192): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦, what is
// sent, and when the answer is marked stale by the business key (the company and each field's
// validity and normalised value), and async row i: closing an open panel after CA_2 is cleared
// (`required`). The other async events are in -races and -loading.
import { fa28Inputs } from "@erp/core/textbook";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { assetGroupImpairmentZh as zh } from "../src/asset-group-impairment/asset-group-impairment-labels.ts";
import {
  answer,
  carrying,
  clearCarrying,
  collapse,
  expectReblocked,
  explain,
  field,
  higherValueInUse,
  issueOf,
  mendCarrying,
  netFairValue,
  open,
  openAndSend,
  panel,
  rowCount,
  sentBodies,
  stale,
  type,
  usable,
} from "./asset-group-impairment-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** FA-28 answered once by the default demo answer. */
async function answered() {
  const fetcher = await open("?sample=FA-28");
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  return fetcher;
}

describe("FAMA-55 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=FA-28");
    const head = screen.getByRole("heading", { name: zh["agi.title"], level: 3 }).parentElement;
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason; clicks open nothing", async () => {
    const fetcher = await open();
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["agi.incomplete"]);
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("a cleared CA_2 blocks a closed ✦ and hides the result; an open panel still collapses", async () => {
    await answered();
    clearCarrying();
    expect(issueOf("assets.1.carrying")).toBe(zh["agi.issue.required"]);
    expect(rowCount()).toBe(0);
    expect(answer("演示解读")).toBeTruthy();
    expect(stale()).toBe(zh["agi.stale"]);
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["agi.fixFields"]);
  });

  it("sends exactly the core's four inputs: no k, sample, status, allocation or claims", async () => {
    const fetcher = await open("?sample=FA-28");
    await openAndSend(fetcher);
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "assetGroupImpairment", input: fa28Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["FA-28", '"count"', '"status"', '"claims"', '"rows"', '"loss"'])
      expect(sent).not.toContain(text);
  });

  it("a different valid input marks the answer stale; the same input in other digits does not", async () => {
    await answered();
    type(field("goodwill"), "0600000");
    type(field("groupNetFairValue"), "3800000.0");
    type(field("count"), "03");
    type(carrying(1), "1000000");
    type(netFairValue(1), " ");
    expect(stale()).toBe("");
    higherValueInUse();
    expect(stale()).toBe(zh["agi.stale"]);
    expect(answer("演示解读")).toBeTruthy();
    type(field("valueInUse"), "4000000");
    expect(stale()).toBe("");
  });

  it("an invalid net fair value marks the answer stale; mending it clears the notice", async () => {
    await answered();
    type(netFairValue(1), "1.234");
    expect(issueOf("assets.0.netFairValue")).toBe(zh["agi.issue.amount"]);
    expect(stale()).toBe(zh["agi.stale"]);
    collapse();
    expect(explain().title).toBe(zh["agi.fixFields"]);
    type(netFairValue(1), "");
    expect(stale()).toBe("");
    expect(usable()).toBe(true);
  });

  it("loading FA-28 restores the answered input; collapsing drops the notice", async () => {
    await answered();
    higherValueInUse();
    expect(stale()).toBe(zh["agi.stale"]);
    fireEvent.click(screen.getByRole("button", { name: zh["agi.sample"] }));
    expect(stale()).toBe("");
    higherValueInUse();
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
    "i: closing the panel with %s after CA_2 is cleared blocks ✦ again until it is mended",
    async (_how, close) => {
      await answered();
      clearCarrying();
      close();
      expect(panel()).toBeNull();
      expect(document.activeElement).toBe(explain());
      expectReblocked();
      mendCarrying();
      expect(usable()).toBe(true);
      fireEvent.click(explain());
      expect(panel()).toBeTruthy();
    },
  );
});
