// FAMA-93 (D1348): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦ and in which
// order, what is sent, and every entry the task lists that makes an answer stale — each of the
// thirteen fields, loading MA-43 — while nothing else does (the business key: the company and each
// field's validity and normalised value). Also a′'s cases and the legal edits (Ku 40, b; Ku 0.5,
// c; probability 5 4.99, case x1). The cleared Ku and the loaded path are in
// safety-stock-state-paths.test.tsx. As FAMA-91's working-capital-financing-state.test.tsx.
import {
  type SafetyStockField,
  type SafetyStockInput,
  safetyStockClaimFigures,
  safetyStockClaimText,
} from "@erp/core/contracts/safety-stock";
import {
  ma43Contrasts,
  ma43Inputs,
  ma43SafetyStock,
  type SafetyStockContrast,
  withMa43,
} from "@erp/core/textbook";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { businessKey, fieldCodes } from "../src/safety-stock/safety-stock-form.ts";
import { safetyStockZh as zh } from "../src/safety-stock/safety-stock-labels.ts";
import {
  answered,
  breakRule,
  claims,
  collapse,
  costlyChange,
  expectReblocked,
  explain,
  fill,
  fixReason,
  groupedText,
  input,
  issueOf,
  lowestRowsOf,
  lowestTable,
  mendRule,
  mendStockoutCost,
  missingReason,
  open,
  panel,
  rules,
  sampleButton,
  sentBodies,
  stale,
  tables,
  type,
  usable,
} from "./safety-stock-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** The business key of company A with `input`. */
const keyOf = (input: SafetyStockInput) => businessKey("A", input, fieldCodes(input));

/**
 * Each field other than a probability with another valid value that keeps a result: the answer
 * becomes stale. A probability cannot change alone without breaking the whole-set rule, which
 * closes the panel, so the probabilities are covered by the business key below.
 */
const changes = [
  ["ordersPerYear", "12.01"],
  ["stockoutCostPerUnit", "4.01"],
  ["carryingCostPerUnit", "3.01"],
  ["demand1", "81"],
  ["demand2", "91"],
  ["demand3", "101"],
  ["demand4", "111"],
  ["demand5", "121"],
] as const satisfies readonly (readonly [SafetyStockField, string])[];

/** The Chinese sentences a contrast's claims choose. */
function claimsOf({ inputs, expected }: SafetyStockContrast) {
  const figures = safetyStockClaimFigures(expected, inputs, (value) => groupedText(value));
  return safetyStockClaimText("zh", expected.claims, figures);
}

describe("FAMA-93 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=MA-43");
    const head = screen.getByRole("heading", { name: zh["ss.results"], level: 3 }).parentElement;
    expect(head?.classList.contains("ss-head")).toBe(true);
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(explain().getAttribute("aria-label")).toBe("解读保险储备");
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason naming 年订货次数; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(missingReason("ordersPerYear"));
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("blocks in order: a result none, the rule out of scope, a field problem before the rule", async () => {
    await open("?sample=MA-43");
    expect(explain().title).toBe("");
    breakRule();
    expectReblocked(zh["ss.outOfScope"]);
    type(input("carryingCostPerUnit"), "1.234");
    expect(rules()).toEqual([]);
    expectReblocked(fixReason("carryingCostPerUnit"));
    type(input("carryingCostPerUnit"), "");
    expectReblocked(missingReason("carryingCostPerUnit"));
    type(input("carryingCostPerUnit"), ma43Inputs.carryingCostPerUnit);
    expectReblocked(zh["ss.outOfScope"]);
    mendRule();
    expect(usable()).toBe(true);
  });

  it("sends exactly the thirteen trimmed inputs: no sample, result, claims or company name", async () => {
    const fetcher = await answered(() => type(input("ordersPerYear"), "  12  "));
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "safetyStock", input: ma43Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["MA-43", '"status"', '"claims"', '"result"', "甲公司"])
      expect(sent).not.toContain(text);
  });

  it.each(changes)("%s → %s marks the answer stale", async (name, value) => {
    await answered();
    type(input(name), value);
    expect(stale()).toBe(zh["ss.stale"]);
    expect(tables().length).toBeGreaterThan(0);
    type(input(name), ma43Inputs[name]);
    expect(stale()).toBe("");
  });

  it("loading MA-43 after case b's answer marks it stale; collapsing drops the notice", async () => {
    await answered(() => fill(ma43Contrasts.costlyStockout.inputs));
    fireEvent.click(sampleButton());
    expect(stale()).toBe(zh["ss.stale"]);
    collapse();
    expect(stale()).toBe("");
  });
});

describe("FAMA-93 ✦ state table: a′ and legal edits", () => {
  it("a′: the key changes for any other probability, demand 1 80.0 and probability 1 5%, but not for N 12.00, 012 or demand 1 080", () => {
    const sample = keyOf(ma43Inputs);
    for (const level of [1, 2, 3, 4, 5] as const)
      expect(keyOf(withMa43({ [`probability${level}`]: "5.01" }))).not.toBe(sample);
    expect(keyOf(withMa43({ demand1: "80.0" }))).not.toBe(sample);
    expect(keyOf(withMa43({ probability1: "5%" }))).not.toBe(sample);
    expect(keyOf(withMa43({ ordersPerYear: "12.00" }))).toBe(sample);
    expect(keyOf(withMa43({ ordersPerYear: "012" }))).toBe(sample);
    expect(keyOf(withMa43({ demand1: "080" }))).toBe(sample);
    expect(keyOf(withMa43({ probability1: "5.00" }))).toBe(sample);
  });

  it.each([
    ["N 12 → 12.00", "ordersPerYear", "12.00"],
    ["N 12 → 012", "ordersPerYear", "012"],
    ["demand 1 80 → 080", "demand1", "080"],
  ] as const)("a′: %s is the same valid value: not stale", async (_case, name, to) => {
    await answered();
    type(input(name), to);
    expect(stale()).toBe("");
    expect(tables().length).toBeGreaterThan(0);
  });

  it.each([
    ["demand 1 80 → 80.0", "demand1", "80.0", "ss.issue.whole"],
    ["probability 1 5 → 5%", "probability1", "5%", "ss.issue.invalid"],
  ] as const)(
    "a′: %s is invalid: the panel closes, result hidden",
    async (_case, name, value, issue) => {
      await answered();
      type(input(name), value);
      expect(panel()).toBeNull();
      expect(stale()).toBe("");
      expect(issueOf(name)).toBe(zh[issue]);
      expect(tables()).toEqual([]);
      expect(explain().title).toBe(fixReason(name));
    },
  );

  it("legal edits: Ku 40 (b) leaves no stockout; Ku 0.5 (c) needs no safety stock", async () => {
    await answered();
    expect(claims()).toEqual(claimsOf(ma43SafetyStock));
    costlyChange();
    expect(stale()).toBe(zh["ss.stale"]);
    expect(lowestTable()).toEqual(lowestRowsOf(ma43Contrasts.costlyStockout));
    expect(claims()).toEqual(claimsOf(ma43Contrasts.costlyStockout));
    mendStockoutCost();
    const { cheapStockout } = ma43Contrasts;
    type(input("stockoutCostPerUnit"), cheapStockout.inputs.stockoutCostPerUnit);
    expect(stale()).toBe(zh["ss.stale"]);
    expect(claims()).toEqual(claimsOf(cheapStockout));
  });

  it("legal edit: probability 5 4.99 (x1) shows only the whole-set rule; ✦ out of scope until mended", async () => {
    await answered();
    breakRule();
    expect(rules()).toEqual([zh["ss.rule.probability_sum"]]);
    expect(claims()).toEqual([]);
    expect(panel()).toBeNull();
    expectReblocked("不在本页范围，先修改输入");
    mendRule();
    expect(usable()).toBe(true);
  });
});
