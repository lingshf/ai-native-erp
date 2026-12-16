// FAMA-64 (D1256): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦, what is
// sent, and every entry the task lists that makes an answer stale — each of the seven fields, a
// broken whole-set rule (rb), loading FA-33 — while nothing else does (the business key: the
// company and each field's validity and normalised value). Also a′'s two cases, async row i:
// closing an open panel after C is cleared (`required`), once by click and once by Esc, and the
// loaded path of A → B → A. Switching company is also in -races (row g) and -loading.
import type { HeldForSaleField } from "@erp/core/contracts/held-for-sale";
import { fa33Contrasts, fa33Inputs } from "@erp/core/textbook";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { heldForSaleZh as zh } from "../src/held-for-sale/held-for-sale-labels.ts";
import {
  breakBookValue,
  clearCost,
  collapse,
  expectReblocked,
  explain,
  fill,
  input,
  issueOf,
  measurement,
  mendBookValue,
  mendCost,
  open,
  openAndSend,
  panel,
  press,
  ruleNotes,
  sampleButton,
  sentBodies,
  stale,
  switchCompany,
  threePlaceValue,
  type,
  usable,
} from "./held-for-sale-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** FA-33 (or the page after `setUp`) answered once by the default demo answer. */
async function answered(setUp: () => void = () => {}) {
  const fetcher = await open("?sample=FA-33");
  setUp();
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  expect(stale()).toBe("");
  return fetcher;
}

/** Each field with another valid value: the answer becomes stale. */
const changes: [HeldForSaleField, string][] = [
  ["cost", "1000000.01"],
  ["accumulatedDepreciation", "400000.01"],
  ["priorImpairment", "50000.01"],
  ["classificationFairValue", "520000.01"],
  ["classificationCostsToSell", "20000.01"],
  ["closingFairValue", "540000.01"],
  ["closingCostsToSell", "15000.01"],
];

describe("FAMA-64 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=FA-33");
    const head = screen.getByRole("heading", { name: zh["hfs.title"], level: 3 }).parentElement;
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(explain().getAttribute("aria-label")).toBe("解读持有待售资产");
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(zh["hfs.incomplete"]);
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("sends exactly the seven inputs: no sample, result, claims or company name", async () => {
    const fetcher = await answered();
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "heldForSale", input: fa33Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["FA-33", '"status"', '"claims"', '"result"', '"bookValue"', "甲公司"])
      expect(sent).not.toContain(text);
  });

  it.each(changes)("%s → %s marks the answer stale", async (name, value) => {
    await answered();
    type(input(name), value);
    expect(stale()).toBe(zh["hfs.stale"]);
    type(input(name), fa33Inputs[name]);
    expect(stale()).toBe("");
  });

  it("loading FA-33 after case b's answer marks it stale; collapsing drops the notice", async () => {
    await answered(() => fill(fa33Contrasts.impairment.inputs));
    fireEvent.click(sampleButton());
    expect(stale()).toBe(zh["hfs.stale"]);
    collapse();
    expect(stale()).toBe("");
  });

  it("a′: FV1 540000 → 540000.0 and 0540000 are the same valid value: not stale", async () => {
    await answered(() => type(input("closingFairValue"), "540000"));
    type(input("closingFairValue"), "540000.0");
    expect(stale()).toBe("");
    type(input("closingFairValue"), "0540000");
    expect(stale()).toBe("");
    expect(measurement()).toHaveLength(10);
  });

  it("a′: FV1 540000 → 540000.001 is the same number but invalid: stale, result hidden", async () => {
    await answered(() => type(input("closingFairValue"), "540000"));
    threePlaceValue();
    expect(stale()).toBe(zh["hfs.stale"]);
    expect(issueOf("closingFairValue")).toBe(zh["hfs.issue.invalid"]);
    expect(measurement()).toEqual([]);
    collapse();
    expect(explain().title).toBe(zh["hfs.fixFields"]);
  });

  it("rb: I0 600,000.01 makes the answer stale; a closed ✦ is blocked as out of scope", async () => {
    await answered();
    breakBookValue();
    expect(ruleNotes()).toEqual([zh["hfs.rule.book_value_negative"]]);
    expect(measurement()).toEqual([]);
    expect(stale()).toBe(zh["hfs.stale"]);
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expectReblocked(zh["hfs.outOfScope"]);
    mendBookValue();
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
      clearCost();
      expect(measurement()).toEqual([]);
      expect(usable()).toBe(true);
      close();
      expect(panel()).toBeNull();
      expect(document.activeElement).toBe(explain());
      expectReblocked(zh["hfs.incomplete"]);
      mendCost();
      expect(usable()).toBe(true);
      fireEvent.click(explain());
      expect(panel()).toBeTruthy();
    },
  );

  it("loaded path: after an answer, C cleared → B → A leaves ✦ blocked; click and Enter send nothing", async () => {
    const fetcher = await answered();
    clearCost();
    switchCompany("BRANCH");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=BRANCH"));
    switchCompany("DEFAULT");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=DEFAULT"));
    expect(measurement()).toEqual([]);
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-expanded")).toBe("false");
    expectReblocked(zh["hfs.incomplete"]);
    explain().focus();
    press("Enter");
    expect(panel()).toBeNull();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});
