// FAMA-80 (D1316): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦ and in which
// order, what is sent, and every entry the task lists that makes an answer stale — each of the five
// fields, loading MA-36 — while nothing else does (the business key: the company and each field's
// validity and normalised value). Also a′'s cases and the two legal edits (case a, then case b).
// The rule break, cleared b and the loaded path are in sustainable-growth-state-paths.test.tsx.
import type {
  SustainableGrowthField,
  SustainableGrowthInput,
} from "@erp/core/contracts/sustainable-growth";
import { ma36Contrasts, ma36Inputs, withMa36 } from "@erp/core/textbook";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { businessKey, fieldCodes } from "../src/sustainable-growth/sustainable-growth-form.ts";
import { sustainableGrowthZh as zh } from "../src/sustainable-growth/sustainable-growth-labels.ts";
import {
  answered,
  breakRule,
  claims,
  collapse,
  expectReblocked,
  explain,
  fill,
  fixReason,
  fractionalGrowth,
  growth,
  input,
  issueOf,
  mendGrowth,
  mendRetention,
  missingReason,
  open,
  panel,
  planBeyondRetention,
  planWithin,
  rules,
  sampleButton,
  sentBodies,
  stale,
  type,
  usable,
  valueAt,
} from "./sustainable-growth-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** The business key of company A with `input`. */
const keyOf = (input: SustainableGrowthInput) => businessKey("A", input, fieldCodes(input));

/** Each field with another valid value: the answer becomes stale. */
const changes: [SustainableGrowthField, string][] = [
  ["profitMargin", "10.01"],
  ["assetTurnover", "1.01"],
  ["equityMultiplier", "2.01"],
  ["retentionRatio", "40.01"],
  ["plannedGrowth", "12.01"],
];

describe("FAMA-80 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=MA-36");
    const head = screen.getByRole("heading", { name: zh["sg.results"], level: 3 }).parentElement;
    expect(head?.classList.contains("sg-head")).toBe(true);
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(explain().getAttribute("aria-label")).toBe("解读可持续增长率");
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason naming 销售净利率; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(missingReason("profitMargin"));
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("blocks in order: a result none, the rule out of scope, a field problem before the rule", async () => {
    await open("?sample=MA-36");
    expect(explain().title).toBe("");
    breakRule();
    expectReblocked(zh["sg.outOfScope"]);
    type(input("plannedGrowth"), "12%");
    expect(rules()).toEqual([]);
    expectReblocked(fixReason("plannedGrowth"));
    type(input("plannedGrowth"), "");
    expectReblocked(missingReason("plannedGrowth"));
    type(input("plannedGrowth"), ma36Inputs.plannedGrowth);
    expectReblocked(zh["sg.outOfScope"]);
    mendRetention();
    expect(usable()).toBe(true);
  });

  it("sends exactly the five inputs: no sample, result, claims or company name", async () => {
    const fetcher = await answered();
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "sustainableGrowth", input: ma36Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["MA-36", '"status"', '"claims"', '"result"', '"returnOnEquity"', "甲公司"])
      expect(sent).not.toContain(text);
  });

  it.each(changes)("%s → %s marks the answer stale", async (name, value) => {
    await answered();
    type(input(name), value);
    expect(stale()).toBe(zh["sg.stale"]);
    type(input(name), ma36Inputs[name]);
    expect(stale()).toBe("");
  });

  it("loading MA-36 after case a's answer marks it stale; collapsing drops the notice", async () => {
    await answered(() => fill(ma36Contrasts.within.inputs));
    fireEvent.click(sampleButton());
    expect(stale()).toBe(zh["sg.stale"]);
    collapse();
    expect(stale()).toBe("");
  });
});

describe("FAMA-80 ✦ state table: a′ and legal edits", () => {
  it("a′: the key changes for gp 12 → 12.001 (now invalid) but not for 12.0, 012 or 12.00", () => {
    const gp12 = keyOf(withMa36({ plannedGrowth: "12" }));
    expect(keyOf(withMa36({ plannedGrowth: "12.001" }))).not.toBe(gp12);
    expect(keyOf(withMa36({ plannedGrowth: "12.0" }))).toBe(gp12);
    expect(keyOf(withMa36({ plannedGrowth: "012" }))).toBe(gp12);
    expect(keyOf(ma36Inputs)).toBe(gp12);
  });

  it.each([
    ["gp 12 → 12.0", "12.0"],
    ["gp 12 → 012", "012"],
  ] as const)("a′: %s is the same valid value: not stale", async (_case, to) => {
    await answered(mendGrowth);
    type(input("plannedGrowth"), to);
    expect(stale()).toBe("");
    expect(growth()).toHaveLength(3);
  });

  it("a′: gp 12 → 12.001 is invalid: the panel closes, result hidden", async () => {
    await answered(mendGrowth);
    fractionalGrowth();
    expect(panel()).toBeNull();
    expect(stale()).toBe("");
    expect(issueOf("plannedGrowth")).toBe(zh["sg.issue.invalid"]);
    expect(growth()).toEqual([]);
    expect(explain().title).toBe(fixReason("plannedGrowth"));
  });

  it("legal edits: gp 8 (a) turns the gap claim to within; then gp 50 (b) retention cannot close", async () => {
    await answered();
    const method = claims()[0];
    expect(claims()[1]).toBe(
      "计划增长率 12.00% 超过可持续增长率 8.70%；其他比率不变时，利润留存率需提高到 53.57%。",
    );
    planWithin();
    expect(stale()).toBe(zh["sg.stale"]);
    expect(valueAt(2)).toBe(ma36Contrasts.within.expected.requiredRetention);
    expect(claims()).toEqual([
      method,
      "计划增长率 8.00% 不超过可持续增长率 8.70%，不必增发新股或改变经营效率、财务政策。",
    ]);
    planBeyondRetention();
    expect(stale()).toBe(zh["sg.stale"]);
    expect(valueAt(2)).toBe(ma36Contrasts.cannotClose.expected.requiredRetention);
    expect(claims()).toEqual([
      method,
      "计划增长率 50.00% 超过可持续增长率 8.70%；其他比率不变时所需利润留存率 166.67% 超过 100%，只提高留存做不到，需提高经营效率、财务杠杆或增发新股。",
    ]);
  });
});
