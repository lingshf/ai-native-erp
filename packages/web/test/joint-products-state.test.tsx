// FAMA-44 (D1130): the ✦ state table (task "入口与提示的状态转换"): what blocks ✦, what is sent, and
// when the answer is marked stale. The async events are in the -races file.
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { jointProductsZh as zh } from "../src/management/joint-products-labels.ts";
import {
  answer,
  breakFurther,
  collapse,
  comparison,
  doubleCost,
  explain,
  field,
  jointCost,
  mendFurther,
  open,
  openAndSend,
  panel,
  restoreCost,
  sentBodies,
  stale,
  type,
} from "./joint-products-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** MA-18 answered once by the default demo answer. */
async function answered() {
  const fetcher = await open("?sample=MA-18");
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  return fetcher;
}

describe("FAMA-44 ✦ state table", () => {
  it("✦ sits beside the comparison heading with its own accessible name", async () => {
    await open("?sample=MA-18");
    const head = screen.getByRole("heading", { name: zh["joint.results"] }).parentElement;
    expect(head?.contains(explain())).toBe(true);
    expect(explain().getAttribute("aria-disabled")).toBeNull();
  });

  it("an incomplete form blocks a closed ✦ with the reason; clicks open nothing", async () => {
    const fetcher = await open();
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["joint.incomplete"]);
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("a field error hides the result, closes the open panel and blocks ✦ (D1273 ②)", async () => {
    await answered();
    breakFurther();
    expect(comparison()).toBeNull();
    expect(answer("演示解读")).toBeNull();
    expect(stale()).toBe("");
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["joint.fixFields"]);
  });

  it("sends the current input as the core reads it: no names, no page status", async () => {
    const fetcher = await open("?sample=MA-18");
    type(field(1, "quantity"), "4000 ");
    await openAndSend(fetcher);
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({
      kind: "jointProducts",
      input: {
        jointCost: "120000.00",
        products: [
          {
            quantity: "6000",
            splitPrice: "20.00",
            further: { cost: "30000.00", finalPrice: "28.00" },
          },
          { quantity: "4000", splitPrice: "15.00", further: null },
        ],
      },
    });
    const sent = JSON.stringify(body);
    for (const name of ["甲产品", "乙产品", "MA-18", '"status"']) expect(sent).not.toContain(name);
  });

  it("a different valid input keeps the notice; the same input in other digits clears it", async () => {
    await answered();
    type(field(0, "finalPrice"), "28");
    expect(stale()).toBe("");
    doubleCost();
    expect(stale()).toBe(zh["joint.stale"]);
    expect(answer("演示解读")).toBeTruthy();
    restoreCost();
    expect(stale()).toBe("");
  });

  it("an invalid input closes the panel and hides the answer; mending it unblocks ✦", async () => {
    await answered();
    breakFurther();
    expect(panel()).toBeNull();
    expect(answer("演示解读")).toBeNull();
    expect(stale()).toBe("");
    mendFurther();
    expect(explain().getAttribute("aria-disabled")).toBeNull();
  });

  it("loading MA-18 counts as changing the input; collapsing drops the notice", async () => {
    const fetcher = await open("?sample=MA-18");
    doubleCost();
    await openAndSend(fetcher);
    await screen.findByText("演示解读");
    fireEvent.click(screen.getByRole("button", { name: zh["joint.sample"] }));
    expect(jointCost().value).toBe("120000.00");
    expect(stale()).toBe(zh["joint.stale"]);
    collapse();
    expect(stale()).toBe("");
  });
});
