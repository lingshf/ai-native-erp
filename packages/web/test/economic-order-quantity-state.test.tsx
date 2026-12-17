// FAMA-49 (D1142): the ✦ state table (task "入口、状态与键盘"): what blocks ✦, what is sent, when
// the answer is marked stale, and what clearing or refilling Qu shows (rules 24, 26; the real
// keyboard run is the MA-20 walkthrough's). The async events are in the -races file.
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { economicOrderQuantityZh as zh } from "../src/management/economic-order-quantity-labels.ts";
import {
  answer,
  breakLead,
  collapse,
  costColumns,
  costs,
  dropSafetyStock,
  explain,
  field,
  mendLead,
  open,
  openAndSend,
  panel,
  restoreSafetyStock,
  sentBodies,
  stale,
  type,
} from "./economic-order-quantity-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** MA-20 answered once by the default demo answer. */
async function answered() {
  const fetcher = await open("?sample=MA-20");
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  return fetcher;
}

const customHeading = () => costColumns().some((name) => name.startsWith("自定批量"));
/** The page's focusable controls in document order, by id or accessible name. */
const tabOrder = () =>
  [...document.querySelectorAll<HTMLElement>(".eoq input, .eoq button")].map(
    (each) => each.id || each.getAttribute("aria-label") || each.textContent,
  );

describe("FAMA-49 ✦ state table", () => {
  it("✦ sits beside the economic order quantity heading with its own accessible name", async () => {
    await open("?sample=MA-20");
    const head = screen.getByRole("heading", { name: zh["eoq.results"] }).parentElement;
    expect(head?.contains(explain())).toBe(true);
    expect(explain().getAttribute("aria-label")).toBe("解读经济订货量");
    expect(explain().getAttribute("aria-disabled")).toBeNull();
  });

  it("an incomplete form blocks a closed ✦ with the reason; clicks open nothing", async () => {
    const fetcher = await open();
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["eoq.incomplete"]);
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expect(sentBodies(fetcher).length).toBe(0);
  });

  it("a field error hides the result, closes the open panel and blocks ✦ (D1273 ②)", async () => {
    await answered();
    breakLead();
    expect(costs()).toBeNull();
    expect(answer("演示解读")).toBeNull();
    expect(stale()).toBe("");
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["eoq.fixFields"]);
  });

  it("sends the current input as the core reads it: trimmed, no company, no page status", async () => {
    const fetcher = await open("?sample=MA-20");
    type(field("orderCost"), " 200 ");
    await openAndSend(fetcher);
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({
      kind: "economicOrderQuantity",
      input: {
        demand: "3600",
        orderCost: "200",
        holdingCost: "4.00",
        workingDays: "360",
        leadDays: "5",
        safetyStock: "30",
        customQuantity: "400",
      },
    });
    const sent = JSON.stringify(body);
    for (const name of ["MA-20", '"status"', '"facts"', '"star"', '"candidates"'])
      expect(sent).not.toContain(name);
  });

  it("a blank custom size sends no customQuantity key", async () => {
    const fetcher = await open("?sample=MA-20");
    type(field("customQuantity"), "");
    await openAndSend(fetcher);
    const [body] = sentBodies(fetcher);
    const scope = body?.scope as { input: object } | undefined;
    expect(Object.keys(scope?.input ?? {})).toContain("demand");
    expect(Object.keys(scope?.input ?? {})).not.toContain("customQuantity");
  });

  it("a different valid input keeps the notice; the same input in other digits clears it", async () => {
    await answered();
    type(field("orderCost"), "200");
    expect(stale()).toBe("");
    dropSafetyStock();
    expect(stale()).toBe(zh["eoq.stale"]);
    expect(answer("演示解读")).toBeTruthy();
    restoreSafetyStock();
    expect(stale()).toBe("");
  });

  it("an invalid input closes the panel and hides the answer; mending it unblocks ✦", async () => {
    await answered();
    breakLead();
    expect(panel()).toBeNull();
    expect(answer("演示解读")).toBeNull();
    expect(stale()).toBe("");
    mendLead();
    expect(explain().getAttribute("aria-disabled")).toBeNull();
  });

  it("loading MA-20 counts as changing the input; collapsing drops the notice", async () => {
    const fetcher = await open("?sample=MA-20");
    dropSafetyStock();
    await openAndSend(fetcher);
    await screen.findByText("演示解读");
    fireEvent.click(screen.getByRole("button", { name: zh["eoq.sample"] }));
    expect(field("safetyStock").value).toBe("30");
    expect(stale()).toBe(zh["eoq.stale"]);
    collapse();
    expect(stale()).toBe("");
  });

  it("clearing Qu drops the custom column, refilling brings it back; Tab order and ✦ unchanged", async () => {
    await open("?sample=MA-20");
    const before = tabOrder();
    type(field("customQuantity"), "");
    expect(customHeading()).toBe(false);
    expect(document.querySelector(".eoq-extra")).toBeNull();
    expect(tabOrder()).toEqual(before);
    expect(explain().getAttribute("aria-disabled")).toBeNull();
    type(field("customQuantity"), "400");
    expect(customHeading()).toBe(true);
    expect(tabOrder()).toEqual(before);
  });
});
