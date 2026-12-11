// FAMA-43 (D1129): the ✦ state table (task "入口与提示的状态转换"): what blocks ✦, what is sent, and
// when the answer is marked stale. The async events are in the -races file.
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { intangibleAssetsZh as zh } from "../src/intangible/intangible-assets-labels.ts";
import {
  answer,
  breakMonth,
  collapse,
  explain,
  input,
  mendMonth,
  open,
  openAndSend,
  panel,
  sentBodies,
  shortenLife,
  spending,
  stale,
  tick,
  type,
} from "./intangible-assets-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** FA-22 answered once by the default demo answer. */
async function answered() {
  const fetcher = await open("?sample=FA-22");
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  return fetcher;
}

describe("FAMA-43 ✦ state table", () => {
  it("one ✦ sits beside the amortisation and impairment heading", async () => {
    await open("?sample=FA-22");
    const heading = screen.getByRole("heading", { name: zh["intangible.results"] });
    expect(heading.parentElement?.contains(explain())).toBe(true);
    expect(screen.getAllByRole("button", { name: zh["intangible.explain"] })).toHaveLength(1);
  });

  it("an incomplete form blocks a closed ✦ with the reason; clicks open nothing", async () => {
    const fetcher = await open();
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["intangible.incomplete"]);
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("a field error blocks a closed ✦ and hides the result; an open panel still collapses", async () => {
    await answered();
    breakMonth();
    expect(spending()).toBeNull();
    expect(answer("演示解读")).toBeTruthy();
    expect(stale()).toBe(zh["intangible.stale"]);
    expect(explain().getAttribute("aria-disabled")).toBeNull();
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    expect(explain().title).toBe(zh["intangible.fixFields"]);
  });

  it("sends the input as the core reads it: no name, no page status, an unticked test is null", async () => {
    const fetcher = await open("?sample=FA-22");
    fireEvent.click(tick());
    await openAndSend(fetcher);
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({
      kind: "intangibleAsset",
      input: {
        research: "300000.00",
        developmentExpensed: "200000.00",
        developmentCapitalised: "1200000.00",
        lifeYears: "10",
        startMonth: "4",
        impairment: null,
      },
    });
    const sent = JSON.stringify(body);
    for (const name of ["新型电池管理软件", "Battery", "FA-22", '"status"', '"result"'])
      expect(sent).not.toContain(name);
  });

  it("a ticked test sends its year and recoverable amount", async () => {
    const fetcher = await open("?sample=FA-22");
    await openAndSend(fetcher);
    expect(sentBodies(fetcher)[0]?.scope).toMatchObject({
      input: { impairment: { year: "3", recoverable: "800000.00" } },
    });
  });

  it("a different valid input keeps the notice; the same input in other digits or name clears it", async () => {
    await answered();
    type(input("research"), "300000");
    type(input("name"), "另一个项目");
    expect(stale()).toBe("");
    shortenLife();
    expect(stale()).toBe(zh["intangible.stale"]);
    expect(answer("演示解读")).toBeTruthy();
    type(input("lifeYears"), "10");
    expect(stale()).toBe("");
    fireEvent.click(tick());
    expect(stale()).toBe(zh["intangible.stale"]);
  });

  it("an invalid input marks the answer stale; mending it clears the notice", async () => {
    await answered();
    breakMonth();
    expect(stale()).toBe(zh["intangible.stale"]);
    mendMonth();
    expect(stale()).toBe("");
  });

  it("loading FA-22 counts as changing the input; collapsing drops the notice", async () => {
    const fetcher = await open("?sample=FA-22");
    shortenLife();
    await openAndSend(fetcher);
    await screen.findByText("演示解读");
    fireEvent.click(screen.getByRole("button", { name: zh["intangible.sample"] }));
    expect(input("lifeYears").value).toBe("10");
    expect(stale()).toBe(zh["intangible.stale"]);
    collapse();
    expect(stale()).toBe("");
  });
});
