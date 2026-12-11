// FAMA-48 (D1141): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦, what is
// sent, and when the answer is marked stale. The async events are in the -races file.
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { provisionsZh as zh } from "../src/provisions/provisions-labels.ts";
import {
  answer,
  breakSum,
  carrying,
  collapse,
  disclose,
  explain,
  input,
  mendSum,
  open,
  openAndSend,
  panel,
  recognise,
  sentBodies,
  stale,
  type,
} from "./provisions-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** FA-24 answered once by the default demo answer. */
async function answered() {
  const fetcher = await open("?sample=FA-24");
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  return fetcher;
}

describe("FAMA-48 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=FA-24");
    const head = screen.getByRole("heading", { name: zh["prov.results"] }).parentElement;
    expect(head?.contains(explain())).toBe(true);
    expect(explain().getAttribute("aria-disabled")).toBeNull();
  });

  it("an empty form blocks a closed ✦ with the reason; clicks open nothing", async () => {
    const fetcher = await open();
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["prov.incomplete"]);
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("a field error blocks a closed ✦ and hides the result; an open panel still collapses", async () => {
    await answered();
    breakSum();
    expect(carrying()).toBeUndefined();
    expect(answer("演示解读")).toBeTruthy();
    expect(stale()).toBe(zh["prov.stale"]);
    expect(explain().getAttribute("aria-disabled")).toBeNull();
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["prov.fixFields"]);
  });

  it("sends the current mode's input as the core reads it: no row keys, sample or result", async () => {
    const fetcher = await open("?sample=FA-24");
    type(input("likelihood"), "90 ");
    await openAndSend(fetcher);
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({
      kind: "provisions",
      input: {
        mode: "population",
        outcomes: [
          { amount: "0.00", probability: "80" },
          { amount: "300000.00", probability: "15" },
          { amount: "1200000.00", probability: "5" },
        ],
        likelihood: "90",
        years: "1",
        rate: "5",
        reimbursement: "30000.00",
        reimbursementCertainty: "96",
      },
    });
    const sent = JSON.stringify(body);
    for (const text of ["FA-24", '"id"', '"status"', '"low"', '"carrying"'])
      expect(sent).not.toContain(text);
  });

  it("a different valid input keeps the notice; the same input in other digits clears it", async () => {
    await answered();
    type(input("likelihood"), "90.00");
    expect(stale()).toBe("");
    disclose();
    expect(stale()).toBe(zh["prov.stale"]);
    expect(answer("演示解读")).toBeTruthy();
    recognise();
    expect(stale()).toBe("");
  });

  it("an invalid input marks the answer stale; mending it clears the notice", async () => {
    await answered();
    breakSum();
    expect(stale()).toBe(zh["prov.stale"]);
    mendSum();
    expect(stale()).toBe("");
  });

  it("another basis is a change; back and loading FA-24 restore it; collapsing drops the notice", async () => {
    await answered();
    fireEvent.change(input("mode"), { target: { value: "single" } });
    expect(stale()).toBe(zh["prov.stale"]);
    fireEvent.change(input("mode"), { target: { value: "population" } });
    expect(stale()).toBe("");
    fireEvent.click(screen.getByRole("button", { name: "删除结果 3" }));
    expect(stale()).toBe(zh["prov.stale"]);
    fireEvent.click(screen.getByRole("button", { name: zh["prov.sample"] }));
    expect(stale()).toBe("");
    disclose();
    collapse();
    expect(stale()).toBe("");
  });
});
