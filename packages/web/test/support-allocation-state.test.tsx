// FAMA-42 (D1120): the ✦ state table (task "入口与提示的状态转换"): what blocks ✦, what is sent, and
// when the answer is marked stale. The async events are in the -races file.
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { supportAllocationZh as zh } from "../src/management/support-allocation-labels.ts";
import {
  answer,
  breakRow,
  collapse,
  comparison,
  cost,
  explain,
  mendRow,
  moveUp,
  open,
  openAndSend,
  panel,
  sentBodies,
  stale,
  type,
} from "./support-allocation-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** MA-17 answered once by the default demo answer. */
async function answered() {
  const fetcher = await open("?sample=MA-17");
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  return fetcher;
}

describe("FAMA-42 ✦ state table", () => {
  it("an incomplete form blocks a closed ✦ with the reason; clicks open nothing", async () => {
    const fetcher = await open();
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["support.incomplete"]);
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("a field error hides the result, closes the open panel and blocks ✦ (D1273 ②)", async () => {
    await answered();
    breakRow();
    expect(comparison()).toBeNull();
    expect(answer("演示解读")).toBeNull();
    expect(stale()).toBe("");
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["support.fixFields"]);
  });

  it("sends the current input as the core reads it: no names, no page status", async () => {
    const fetcher = await open("?sample=MA-17");
    type(cost(1), "40000");
    await openAndSend(fetcher);
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({
      kind: "supportAllocation",
      input: {
        services: [
          { cost: "60000.00", toServices: ["", "20"], toProduction: ["50", "30"] },
          { cost: "40000", toServices: ["10", ""], toProduction: ["40", "50"] },
        ],
        productionCount: 2,
      },
    });
    const sent = JSON.stringify(body);
    for (const name of ["机修", "供电", "一车间", "二车间", "MA-17", '"status"'])
      expect(sent).not.toContain(name);
  });

  it("a different valid input keeps the notice; the same input in other digits clears it", async () => {
    await answered();
    expect(stale()).toBe("");
    type(cost(0), "60000");
    expect(stale()).toBe("");
    moveUp("S2 供电");
    expect(stale()).toBe(zh["support.stale"]);
    expect(answer("演示解读")).toBeTruthy();
    moveUp("S2 机修");
    expect(stale()).toBe("");
  });

  it("an invalid input closes the panel and hides the answer; mending it unblocks ✦", async () => {
    await answered();
    breakRow();
    expect(panel()).toBeNull();
    expect(answer("演示解读")).toBeNull();
    expect(stale()).toBe("");
    mendRow();
    expect(explain().getAttribute("aria-disabled")).toBeNull();
  });

  it("loading MA-17 counts as changing the input; collapsing drops the notice", async () => {
    const fetcher = await open("?sample=MA-17");
    type(cost(0), "61000");
    await openAndSend(fetcher);
    await screen.findByText("演示解读");
    fireEvent.click(screen.getByRole("button", { name: zh["support.sample"] }));
    expect(cost(0).value).toBe("60000.00");
    expect(stale()).toBe(zh["support.stale"]);
    collapse();
    expect(stale()).toBe("");
  });
});
