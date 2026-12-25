// FAMA-99 (D1365): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦ and in
// which order, what is sent, and every entry the task lists that makes an answer stale — each of
// the thirteen fields, loading MA-46 — while nothing else does (the business key: the company and
// each field's validity and normalised value). Also a′'s cases and the legal edits (β3 1.50, b;
// β2 2.00 and β3 2.50, a; Rm 6, case x1). The cleared EBIT and the loaded path are in
// capital-structure-state-paths.test.tsx. As FAMA-97's unequal-life-projects-state.test.tsx.
import type {
  CapitalStructureField,
  CapitalStructureInput,
} from "@erp/core/contracts/capital-structure";
import { ma46Contrasts, ma46Inputs, withMa46 } from "@erp/core/textbook";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { businessKey, fieldCodes } from "../src/capital-structure/capital-structure-form.ts";
import { capitalStructureZh as zh } from "../src/capital-structure/capital-structure-labels.ts";
import {
  answered,
  breakRule,
  choiceChange,
  claims,
  collapse,
  expectReblocked,
  explain,
  fill,
  fixReason,
  input,
  issueOf,
  mendBeta3,
  mendRule,
  missingReason,
  open,
  panel,
  planTables,
  rowsOf,
  rules,
  sampleButton,
  sentBodies,
  stale,
  tables,
  type,
  usable,
} from "./capital-structure-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** The business key of company A with `input`. */
const keyOf = (input: CapitalStructureInput) => businessKey("A", input, fieldCodes(input));

/** Each field with another valid value that keeps a result: the answer becomes stale. */
const changes = [
  ["ebit", "5000000.01"],
  ["taxRate", "25.01"],
  ["riskFree", "6.01"],
  ["marketReturn", "10.01"],
  ["debt1", "0.01"],
  ["debtRate1", "0.01"],
  ["beta1", "1.21"],
  ["debt2", "10000000.01"],
  ["debtRate2", "8.01"],
  ["beta2", "1.31"],
  ["debt3", "20000000.01"],
  ["debtRate3", "10.01"],
  ["beta3", "1.81"],
] as const satisfies readonly (readonly [CapitalStructureField, string])[];

/** The page's first sentence: the one naming the best plan. */
const best = () => claims()[0] ?? "";

describe("FAMA-99 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=MA-46");
    const head = screen.getByRole("heading", { name: zh["csd.results"], level: 3 }).parentElement;
    expect(head?.classList.contains("csd-head")).toBe(true);
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(explain().getAttribute("aria-label")).toBe("解读资本结构决策");
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason naming 息税前利润 EBIT; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(missingReason("ebit"));
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("blocks in order: a result none, the rule out of scope, a field problem before the rule", async () => {
    await open("?sample=MA-46");
    expect(explain().title).toBe("");
    breakRule();
    expectReblocked(zh["csd.outOfScope"]);
    type(input("beta2"), "1.234");
    expect(rules()).toEqual([]);
    expectReblocked(fixReason("beta2"));
    type(input("beta2"), "");
    expectReblocked(missingReason("beta2"));
    type(input("beta2"), ma46Inputs.beta2);
    expectReblocked(zh["csd.outOfScope"]);
    mendRule();
    expect(usable()).toBe(true);
  });

  it("sends exactly the thirteen trimmed inputs: no sample, result, claims or company name", async () => {
    const fetcher = await answered(() => type(input("ebit"), "  5000000  "));
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "capitalStructure", input: ma46Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["MA-46", '"status"', '"claims"', '"result"', "甲公司"])
      expect(sent).not.toContain(text);
  });

  it.each(changes)("%s → %s marks the answer stale", async (name, value) => {
    await answered();
    type(input(name), value);
    expect(stale()).toBe(zh["csd.stale"]);
    expect(tables().length).toBeGreaterThan(0);
    type(input(name), ma46Inputs[name]);
    expect(stale()).toBe("");
  });

  it("loading MA-46 after case b's answer marks it stale; collapsing drops the notice", async () => {
    await answered(() => fill(ma46Contrasts.mostDebtBest.inputs));
    fireEvent.click(sampleButton());
    expect(stale()).toBe(zh["csd.stale"]);
    collapse();
    expect(stale()).toBe("");
  });
});

describe("FAMA-99 ✦ state table: a′ and legal edits", () => {
  it("a′: the key changes for T 25% and β1 1.205, not for EBIT 5000000.00, 05000000 or β1 1.20", () => {
    const sample = keyOf(ma46Inputs);
    expect(keyOf(withMa46({ taxRate: "25%" }))).not.toBe(sample);
    expect(keyOf(withMa46({ beta1: "1.205" }))).not.toBe(sample);
    expect(keyOf(withMa46({ ebit: "5000000.00" }))).toBe(sample);
    expect(keyOf(withMa46({ ebit: "05000000" }))).toBe(sample);
    expect(keyOf(withMa46({ beta1: "1.20" }))).toBe(sample);
  });

  it.each([
    ["EBIT 5000000 → 5000000.00", "ebit", "5000000.00"],
    ["EBIT 5000000 → 05000000", "ebit", "05000000"],
    ["β1 1.2 → 1.20", "beta1", "1.20"],
  ] as const)("a′: %s is the same valid value: not stale", async (_case, name, to) => {
    await answered();
    type(input(name), to);
    expect(stale()).toBe("");
    expect(tables().length).toBeGreaterThan(0);
  });

  it.each([
    ["T 25 → 25%", "taxRate", "25%"],
    ["β1 1.2 → 1.205", "beta1", "1.205"],
  ] as const)("a′: %s is invalid: the panel closes, result hidden", async (_case, name, value) => {
    await answered();
    type(input(name), value);
    expect(panel()).toBeNull();
    expect(stale()).toBe("");
    expect(issueOf(name)).toBe(zh["csd.issue.invalid"]);
    expect(tables()).toEqual([]);
    expect(explain().title).toBe(fixReason(name));
  });

  it("legal edits: β3 1.50 (b) chooses plan 3; β2 2.00, β3 2.50 (a) choose plan 1", async () => {
    await answered();
    expect(best()).toContain("两种方法都选方案二");
    choiceChange();
    expect(stale()).toBe(zh["csd.stale"]);
    expect(planTables()).toEqual(rowsOf(ma46Contrasts.mostDebtBest));
    expect(best()).toContain("两种方法都选方案三");
    mendBeta3();
    const { noDebtBest } = ma46Contrasts;
    type(input("beta2"), noDebtBest.inputs.beta2);
    type(input("beta3"), noDebtBest.inputs.beta3);
    expect(stale()).toBe(zh["csd.stale"]);
    expect(planTables()).toEqual(rowsOf(noDebtBest));
    expect(best()).toContain("两种方法都选方案一");
    expect(claims()[1]).toBe(
      "没有方案的企业价值高于债务最少的方案：这组数字下，增加债务没有提高企业价值。",
    );
  });

  it("legal edit: Rm 6 (x1) shows only the whole-set rule; ✦ out of scope until mended", async () => {
    await answered();
    breakRule();
    expect(rules()).toEqual([zh["csd.rule.market_not_above_risk_free"]]);
    expect(claims()).toEqual([]);
    expect(panel()).toBeNull();
    expectReblocked("不在本页范围，先修改输入");
    mendRule();
    expect(usable()).toBe(true);
  });
});
