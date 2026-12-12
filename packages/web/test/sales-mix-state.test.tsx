// FAMA-53 (D1174): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦, what is
// sent, and when the answer is marked stale by the business key. W ≤ 0 is a result, so ✦ stays
// usable. The async events are in -races and -loading.
import { ma22Contrasts, ma22Inputs } from "@erp/core/textbook";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { salesMixZh as zh } from "../src/sales-mix/sales-mix-labels.ts";
import {
  answer,
  badPrice,
  breakEvenRevenue,
  collapse,
  explain,
  field,
  figure,
  fill,
  issueOf,
  mendMix,
  moveMix,
  open,
  openAndSend,
  panel,
  removeButton,
  restoreMix,
  sampleButton,
  sentBodies,
  stale,
  type,
  usable,
  zeroMix,
} from "./sales-mix-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** MA-22 answered once by the default demo answer. */
async function answered() {
  const fetcher = await open("?sample=MA-22");
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  return fetcher;
}

describe("FAMA-53 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=MA-22");
    const head = screen.getByRole("heading", { name: zh["sm.title"], level: 3 }).parentElement;
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason; clicks open nothing", async () => {
    const fetcher = await open();
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["sm.incomplete"]);
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("W ≤ 0 is a result: no break-even shows, yet ✦ is usable and sends", async () => {
    const fetcher = await open();
    fill(ma22Contrasts.growingLoss.inputs);
    expect(figure(zh["sm.figure.compositeMargin"])).toBe("−10.00");
    expect(breakEvenRevenue()).toBeUndefined();
    expect(usable()).toBe(true);
    await openAndSend(fetcher);
    expect(sentBodies(fetcher)[0]?.scope).toEqual({
      kind: "salesMix",
      input: ma22Contrasts.growingLoss.inputs,
    });
  });

  it("a mix of 0 blocks a closed ✦ and hides the result; an open panel still collapses", async () => {
    await answered();
    zeroMix();
    expect(breakEvenRevenue()).toBeUndefined();
    expect(answer("演示解读")).toBeTruthy();
    expect(stale()).toBe(zh["sm.stale"]);
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["sm.fixFields"]);
  });

  it("sends exactly the core's input: no row keys, sample, status or result", async () => {
    const fetcher = await open("?sample=MA-22");
    await openAndSend(fetcher);
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "salesMix", input: ma22Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["MA-22", '"id"', '"status"', '"claims"', '"compositeMargin"'])
      expect(sent).not.toContain(text);
  });

  it("a blank target is sent as null", async () => {
    const fetcher = await open("?sample=MA-22");
    type(field("targetProfit"), "");
    await openAndSend(fetcher);
    expect(sentBodies(fetcher)[0]?.scope).toMatchObject({ input: { targetProfit: null } });
  });

  it("a different valid input marks the answer stale; the same input in other digits does not", async () => {
    await answered();
    type(field("products.0.price"), "100");
    type(field("products.1.variableCost"), "50.0");
    type(field("fixedCosts"), "147000");
    type(field("products.2.mix"), "05");
    expect(issueOf("products.2.mix")).toBe(zh["sm.issue.whole"]);
    restoreMix();
    expect(stale()).toBe("");
    moveMix();
    expect(stale()).toBe(zh["sm.stale"]);
    expect(answer("演示解读")).toBeTruthy();
    restoreMix();
    expect(stale()).toBe("");
  });

  it("a price of three places marks the answer stale; mending it clears the notice", async () => {
    await answered();
    badPrice();
    expect(issueOf("products.1.price")).toBe(zh["sm.issue.amount"]);
    expect(stale()).toBe(zh["sm.stale"]);
    collapse();
    expect(explain().title).toBe(zh["sm.fixFields"]);
    type(field("products.1.price"), "80.00");
    expect(usable()).toBe(true);
  });

  it("a mix of 0 marks the answer stale; mending it clears the notice", async () => {
    await answered();
    zeroMix();
    expect(stale()).toBe(zh["sm.stale"]);
    mendMix();
    expect(stale()).toBe("");
  });

  it("removing a product is a change; loading MA-22 restores it; collapsing drops the notice", async () => {
    await answered();
    fireEvent.click(removeButton(3));
    expect(stale()).toBe(zh["sm.stale"]);
    fireEvent.click(sampleButton());
    expect(stale()).toBe("");
    moveMix();
    collapse();
    expect(stale()).toBe("");
  });
});
