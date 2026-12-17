// FAMA-46 (D1135): the ✦ state table (task "入口与提示的状态转换"): what blocks ✦, what is sent, and
// when the answer is marked stale. The async events are in the -races file.
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { earningsPerShareZh as zh } from "../src/earnings/earnings-per-share-labels.ts";
import {
  answer,
  breakShares,
  collapse,
  diluted,
  explain,
  field,
  lowerAverage,
  mendShares,
  open,
  openAndSend,
  panel,
  restoreAverage,
  sentBodies,
  stale,
  type,
} from "./earnings-per-share-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** FA-23 answered once by the default demo answer. */
async function answered() {
  const fetcher = await open("?sample=FA-23");
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  return fetcher;
}

describe("FAMA-46 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=FA-23");
    const head = screen.getByRole("heading", { name: zh["eps.results"] }).parentElement;
    expect(head?.contains(explain())).toBe(true);
    expect(explain().getAttribute("aria-disabled")).toBeNull();
  });

  it("an empty form blocks a closed ✦ with the reason; clicks open nothing", async () => {
    const fetcher = await open();
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["eps.incomplete"]);
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("a field error hides the result, closes the open panel and blocks ✦ (D1273 ②)", async () => {
    await answered();
    breakShares();
    expect(diluted()).toBeUndefined();
    expect(answer("演示解读")).toBeNull();
    expect(stale()).toBe("");
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["eps.fixFields"]);
  });

  it("sends the current input as the core reads it: no row keys, sample code or page status", async () => {
    const fetcher = await open("?sample=FA-23");
    type(field("options", 0, "averagePrice"), "10 ");
    await openAndSend(fetcher);
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({
      kind: "earningsPerShare",
      input: {
        profit: "12100000.00",
        preferredDividends: "600000.00",
        openingShares: "10000000",
        changes: [
          { month: 4, shares: "2400000" },
          { month: 10, shares: "-1200000" },
        ],
        options: [{ count: "1000000", exercisePrice: "8.00", averagePrice: "10" }],
        convertibles: [{ interest: "800000.00", taxRate: "25", shares: "2000000" }],
      },
    });
    const sent = JSON.stringify(body);
    for (const text of ["FA-23", '"id"', '"status"', '"steps"']) expect(sent).not.toContain(text);
  });

  it("a different valid input keeps the notice; the same input in other digits clears it", async () => {
    await answered();
    type(field("options", 0, "averagePrice"), "10");
    expect(stale()).toBe("");
    lowerAverage();
    expect(stale()).toBe(zh["eps.stale"]);
    expect(answer("演示解读")).toBeTruthy();
    restoreAverage();
    expect(stale()).toBe("");
  });

  it("an invalid input closes the panel and hides the answer; mending it unblocks ✦", async () => {
    await answered();
    breakShares();
    expect(panel()).toBeNull();
    expect(answer("演示解读")).toBeNull();
    expect(stale()).toBe("");
    mendShares();
    expect(explain().getAttribute("aria-disabled")).toBeNull();
  });

  it("removing a row is a change; loading FA-23 restores it; collapsing drops the notice", async () => {
    await answered();
    fireEvent.click(screen.getByRole("button", { name: "删除 O1" }));
    expect(stale()).toBe(zh["eps.stale"]);
    fireEvent.click(screen.getByRole("button", { name: zh["eps.sample"] }));
    expect(stale()).toBe("");
    lowerAverage();
    expect(stale()).toBe(zh["eps.stale"]);
    collapse();
    expect(stale()).toBe("");
  });
});
