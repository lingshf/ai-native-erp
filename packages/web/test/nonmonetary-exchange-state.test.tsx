// FAMA-62 (D1240): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦, what is
// sent, and every entry the task lists that makes an answer stale — each shown field, the basis,
// the boot direction, loading FA-31 — while a hidden boot's change does not (the business key: the
// company, both choices and each shown field's validity and normalised value). Also a′'s two
// cases, a broken whole-set rule (r=) and async row i: closing an open panel after C is cleared
// (`required`), once by click and once by Esc. The other async events are in -races and -loading.
import type { NonmonetaryExchangeField } from "@erp/core/contracts/nonmonetary-exchange";
import { fa31Contrasts, fa31Inputs } from "@erp/core/textbook";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { nonmonetaryExchangeZh as zh } from "../src/nonmonetary-exchange/nonmonetary-exchange-labels.ts";
import {
  answer,
  basisRadio,
  carryingBasis,
  choose,
  clearCarrying,
  collapse,
  directionRadio,
  expectReblocked,
  explain,
  fill,
  input,
  issueOf,
  measures,
  mendBoot,
  mendCarrying,
  open,
  openAndSend,
  panel,
  quarterBoot,
  ruleNotes,
  sentBodies,
  stale,
  type,
  usable,
} from "./nonmonetary-exchange-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** FA-31 (or the page after `setUp`) answered once by the default demo answer. */
async function answered(setUp: () => void = () => {}) {
  const fetcher = await open("?sample=FA-31");
  setUp();
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  expect(stale()).toBe("");
  return fetcher;
}

/** Each shown field with another valid value: the answer becomes stale. */
const changes: [NonmonetaryExchangeField, string][] = [
  ["carryingAmount", "600000.01"],
  ["fairValue", "750000.01"],
  ["boot", "50000.01"],
  ["fees", "10000.01"],
];

describe("FAMA-62 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=FA-31");
    const head = screen.getByRole("heading", { name: zh["ne.title"], level: 3 }).parentElement;
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(zh["ne.incomplete"]);
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("sends exactly both choices and the four amounts: no sample, result, claims or entry", async () => {
    const fetcher = await answered();
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "nonmonetaryExchange", input: fa31Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["FA-31", '"status"', '"claims"', '"result"', '"entries"', "甲公司"])
      expect(sent).not.toContain(text);
  });

  it.each(changes)("%s → %s marks the answer stale", async (name, value) => {
    await answered();
    type(input(name), value);
    expect(stale()).toBe(zh["ne.stale"]);
    expect(answer("演示解读")).toBeTruthy();
  });

  it.each([
    ["the basis", () => choose(basisRadio("no")), () => choose(basisRadio("yes"))],
    [
      "the direction",
      () => choose(directionRadio("received")),
      () => choose(directionRadio("paid")),
    ],
  ])("switching %s marks the answer stale; switching back clears it", async (_w, away, back) => {
    await answered();
    away();
    expect(stale()).toBe(zh["ne.stale"]);
    back();
    expect(stale()).toBe("");
  });

  it("a hidden boot's change never marks the answer stale", async () => {
    await answered(() => choose(directionRadio("none")));
    choose(directionRadio("paid"));
    type(input("boot"), "60000.00");
    choose(directionRadio("none"));
    expect(stale()).toBe("");
  });

  it("loading FA-31 after case c's answer marks it stale; collapsing drops the notice", async () => {
    await answered(() => fill(fa31Contrasts.carryingBasis.inputs));
    fireEvent.click(screen.getByRole("button", { name: zh["ne.sample"] }));
    expect(stale()).toBe(zh["ne.stale"]);
    collapse();
    expect(stale()).toBe("");
  });

  it("c: basis no marks the answer stale and keeps the fair value column as the contrast", async () => {
    await answered();
    carryingBasis();
    expect(stale()).toBe(zh["ne.stale"]);
    expect(measures()[0]).toEqual([zh["ne.cost"], "810,000.00", "660,000.00"]);
  });

  it("a′: F 750000 → 750000.00 and 0750000 are the same valid value: not stale", async () => {
    await answered(() => type(input("fairValue"), "750000"));
    type(input("fairValue"), "750000.00");
    expect(stale()).toBe("");
    type(input("fairValue"), "0750000");
    expect(stale()).toBe("");
    expect(measures()).toHaveLength(2);
  });

  it("a′: F 750000 → 750000.000 is the same number but invalid: stale, result hidden", async () => {
    await answered(() => type(input("fairValue"), "750000"));
    type(input("fairValue"), "750000.000");
    expect(stale()).toBe(zh["ne.stale"]);
    expect(issueOf("fairValue")).toBe(zh["ne.issue.invalid"]);
    expect(measures()).toEqual([]);
    collapse();
    expect(explain().title).toBe(zh["ne.fixFields"]);
  });

  it("r=: the boot 250,000 hides the result and blocks a closed ✦; an open panel still collapses", async () => {
    await answered();
    quarterBoot();
    expect(ruleNotes()).toEqual([zh["ne.rule.boot_ratio_at_least_25"]]);
    expect(measures()).toEqual([]);
    expect(stale()).toBe(zh["ne.stale"]);
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expectReblocked(zh["ne.outOfScope"]);
    mendBoot();
    expect(usable()).toBe(true);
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
    "i: closing the panel with %s after C is cleared blocks ✦ again until it is mended",
    async (_how, close) => {
      await answered();
      clearCarrying();
      expect(usable()).toBe(true);
      close();
      expect(panel()).toBeNull();
      expect(document.activeElement).toBe(explain());
      expectReblocked(zh["ne.incomplete"]);
      mendCarrying();
      expect(usable()).toBe(true);
      fireEvent.click(explain());
      expect(panel()).toBeTruthy();
    },
  );
});
