// FAMA-65 (D1258): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦, what is
// sent, and every entry the task lists that makes an answer stale — each of the eight fields, the
// broken whole-set rule (ri), loading MA-27 — while nothing else does (the business key: the
// company and each field's validity and normalised value). Also a′'s cases, async row i: closing
// an open panel after M is cleared (`required`), once by click and once by Esc, and the loaded
// path of A → B → A. Switching company is also in -races (row g) and -loading.
import type { FinancialLeverageField } from "@erp/core/contracts/financial-leverage";
import { ma27Contrasts, ma27Inputs } from "@erp/core/textbook";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { financialLeverageZh as zh } from "../src/financial-leverage/financial-leverage-labels.ts";
import {
  breakEbit,
  clearMargin,
  collapse,
  expectReblocked,
  explain,
  fill,
  input,
  issueOf,
  mendCost,
  mendMargin,
  open,
  openAndSend,
  panel,
  plans,
  press,
  ruleNotes,
  sampleButton,
  sentBodies,
  stale,
  switchCompany,
  threePlaceCost,
  type,
  usable,
} from "./financial-leverage-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** MA-27 (or the page after `setUp`) answered once by the default demo answer. */
async function answered(setUp: () => void = () => {}) {
  const fetcher = await open("?sample=MA-27");
  setUp();
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  expect(stale()).toBe("");
  return fetcher;
}

/** Each field with another valid value: the answer becomes stale. */
const changes: [FinancialLeverageField, string][] = [
  ["contributionMargin", "3000000.01"],
  ["fixedOperatingCost", "1400000.01"],
  ["existingInterest", "200000.01"],
  ["preferredDividend", "75000.01"],
  ["taxRate", "25.01"],
  ["existingShares", "1000001"],
  ["newShares", "200001"],
  ["newInterest", "200000.01"],
];

describe("FAMA-65 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=MA-27");
    const head = screen.getByRole("heading", { name: zh["flv.title"], level: 3 }).parentElement;
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(explain().getAttribute("aria-label")).toBe("解读财务杠杆与无差别点");
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(zh["flv.incomplete"]);
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("sends exactly the eight inputs: no sample, result, claims or company name", async () => {
    const fetcher = await answered();
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "financialLeverage", input: ma27Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["MA-27", '"status"', '"claims"', '"result"', '"ebit"', "丙公司"])
      expect(sent).not.toContain(text);
  });

  it.each(changes)("%s → %s marks the answer stale", async (name, value) => {
    await answered();
    type(input(name), value);
    expect(stale()).toBe(zh["flv.stale"]);
    type(input(name), ma27Inputs[name]);
    expect(stale()).toBe("");
  });

  it("loading MA-27 after case c's answer marks it stale; collapsing drops the notice", async () => {
    await answered(() => fill(ma27Contrasts.equity.inputs));
    fireEvent.click(sampleButton());
    expect(stale()).toBe(zh["flv.stale"]);
    collapse();
    expect(stale()).toBe("");
  });

  it("a′: F 1400000 → 1400000.0 and 01400000, N → 01000000 are the same valid values: not stale", async () => {
    await answered(() => type(input("fixedOperatingCost"), "1400000"));
    type(input("fixedOperatingCost"), "1400000.0");
    expect(stale()).toBe("");
    type(input("fixedOperatingCost"), "01400000");
    expect(stale()).toBe("");
    type(input("existingShares"), "01000000");
    expect(stale()).toBe("");
    expect(plans()).toHaveLength(5);
  });

  it("a′: F 1400000 → 1400000.001 is the same number but invalid: stale, result hidden", async () => {
    await answered(() => type(input("fixedOperatingCost"), "1400000"));
    threePlaceCost();
    expect(stale()).toBe(zh["flv.stale"]);
    expect(issueOf("fixedOperatingCost")).toBe(zh["flv.issue.invalid"]);
    expect(plans()).toEqual([]);
    collapse();
    expect(explain().title).toBe(zh["flv.fixFields"]);
  });

  it("ri: F 3,000,000 makes the answer stale; a closed ✦ is blocked as out of scope", async () => {
    await answered();
    breakEbit();
    expect(ruleNotes()).toEqual([zh["flv.rule.ebit_not_positive"]]);
    expect(plans()).toEqual([]);
    expect(stale()).toBe(zh["flv.stale"]);
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeNull();
    expectReblocked(zh["flv.outOfScope"]);
    mendCost();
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
    "i: closing the panel with %s after M is cleared blocks ✦ again until it is mended",
    async (_how, close) => {
      await answered();
      clearMargin();
      expect(plans()).toEqual([]);
      expect(usable()).toBe(true);
      close();
      expect(panel()).toBeNull();
      expect(document.activeElement).toBe(explain());
      expectReblocked(zh["flv.incomplete"]);
      mendMargin();
      expect(usable()).toBe(true);
      fireEvent.click(explain());
      expect(panel()).toBeTruthy();
    },
  );

  it("loaded path: after an answer, M cleared → B → A leaves ✦ blocked; click and Enter send nothing", async () => {
    const fetcher = await answered();
    clearMargin();
    switchCompany("BRANCH");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=BRANCH"));
    switchCompany("DEFAULT");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=DEFAULT"));
    expect(plans()).toEqual([]);
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-expanded")).toBe("false");
    expectReblocked(zh["flv.incomplete"]);
    explain().focus();
    press("Enter");
    expect(panel()).toBeNull();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});
