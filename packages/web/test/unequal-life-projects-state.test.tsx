// FAMA-97 (D1362): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦ and in
// which order, what is sent, and every entry the task lists that makes an answer stale — each of
// the seven fields, loading MA-45 — while nothing else does (the business key: the company and
// each field's validity and normalised value). Also a′'s cases and the legal edits (IB 140,000,
// b; IB 170,000, a; nB 3, case x1). The cleared IA and the loaded path are in
// unequal-life-projects-state-paths.test.tsx. As FAMA-95's gradual-supply-state.test.tsx.
import type {
  UnequalLifeProjectsField,
  UnequalLifeProjectsInput,
} from "@erp/core/contracts/unequal-life-projects";
import {
  ma45Contrasts,
  ma45Inputs,
  ma45UnequalLifeProjects,
  type UnequalLifeProjectsContrast,
  withMa45,
} from "@erp/core/textbook";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  businessKey,
  fieldCodes,
} from "../src/unequal-life-projects/unequal-life-projects-form.ts";
import { unequalLifeProjectsZh as zh } from "../src/unequal-life-projects/unequal-life-projects-labels.ts";
import {
  answered,
  breakRule,
  claims,
  collapse,
  choiceChange,
  expectReblocked,
  explain,
  fill,
  fixReason,
  input,
  issueOf,
  mendInvestmentB,
  mendRule,
  missingReason,
  open,
  panel,
  resultTable,
  rowsOf,
  rules,
  sampleButton,
  sentBodies,
  stale,
  tables,
  type,
  usable,
} from "./unequal-life-projects-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** The business key of company A with `input`. */
const keyOf = (input: UnequalLifeProjectsInput) => businessKey("A", input, fieldCodes(input));

/** Each field with another valid value that keeps a result: the answer becomes stale. */
const changes = [
  ["investmentA", "100000.01"],
  ["annualCashFlowA", "45000.01"],
  ["lifeA", "4"],
  ["investmentB", "160000.01"],
  ["annualCashFlowB", "40000.01"],
  ["lifeB", "5"],
  ["discountRate", "10.01"],
] as const satisfies readonly (readonly [UnequalLifeProjectsField, string])[];

/** A contrast's choice claim, and the page's first sentence: the one naming the choice. */
const choiceOf = ({ expected }: UnequalLifeProjectsContrast) => expected.claims.choice;
const chosen = () => claims()[0] ?? "";

describe("FAMA-97 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=MA-45");
    const head = screen.getByRole("heading", { name: zh["ulp.results"], level: 3 }).parentElement;
    expect(head?.classList.contains("ulp-head")).toBe(true);
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(explain().getAttribute("aria-label")).toBe("解读寿命期不同的互斥项目");
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason naming 项目 A 原始投资; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(missingReason("investmentA"));
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("blocks in order: a result none, the rule out of scope, a field problem before the rule", async () => {
    await open("?sample=MA-45");
    expect(explain().title).toBe("");
    breakRule();
    expectReblocked(zh["ulp.outOfScope"]);
    type(input("discountRate"), "1.234");
    expect(rules()).toEqual([]);
    expectReblocked(fixReason("discountRate"));
    type(input("discountRate"), "");
    expectReblocked(missingReason("discountRate"));
    type(input("discountRate"), ma45Inputs.discountRate);
    expectReblocked(zh["ulp.outOfScope"]);
    mendRule();
    expect(usable()).toBe(true);
  });

  it("sends exactly the seven trimmed inputs: no sample, result, claims or company name", async () => {
    const fetcher = await answered(() => type(input("investmentA"), "  100000  "));
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "unequalLifeProjects", input: ma45Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["MA-45", '"status"', '"claims"', '"result"', "甲公司"])
      expect(sent).not.toContain(text);
  });

  it.each(changes)("%s → %s marks the answer stale", async (name, value) => {
    await answered();
    type(input(name), value);
    expect(stale()).toBe(zh["ulp.stale"]);
    expect(tables().length).toBeGreaterThan(0);
    type(input(name), ma45Inputs[name]);
    expect(stale()).toBe("");
  });

  it("loading MA-45 after case b's answer marks it stale; collapsing drops the notice", async () => {
    await answered(() => fill(ma45Contrasts.agreesB.inputs));
    fireEvent.click(sampleButton());
    expect(stale()).toBe(zh["ulp.stale"]);
    collapse();
    expect(stale()).toBe("");
  });
});

describe("FAMA-97 ✦ state table: a′ and legal edits", () => {
  it("a′: the key changes for nA 3.0 and k 10%, not for IA 100000.00, IA 0100000 or nA 03", () => {
    const sample = keyOf(ma45Inputs);
    expect(keyOf(withMa45({ lifeA: "3.0" }))).not.toBe(sample);
    expect(keyOf(withMa45({ discountRate: "10%" }))).not.toBe(sample);
    expect(keyOf(withMa45({ investmentA: "100000.00" }))).toBe(sample);
    expect(keyOf(withMa45({ investmentA: "0100000" }))).toBe(sample);
    expect(keyOf(withMa45({ lifeA: "03" }))).toBe(sample);
  });

  it.each([
    ["IA 100000 → 100000.00", "investmentA", "100000.00"],
    ["IA 100000 → 0100000", "investmentA", "0100000"],
    ["nA 3 → 03", "lifeA", "03"],
  ] as const)("a′: %s is the same valid value: not stale", async (_case, name, to) => {
    await answered();
    type(input(name), to);
    expect(stale()).toBe("");
    expect(tables().length).toBeGreaterThan(0);
  });

  it.each([
    ["nA 3 → 3.0", "lifeA", "3.0", "ulp.issue.whole"],
    ["k 10 → 10%", "discountRate", "10%", "ulp.issue.invalid"],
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

  it("legal edits: IB 140,000 (b) chooses B; IB 170,000 (a) chooses A, ranked alike", async () => {
    await answered();
    expect(choiceOf(ma45UnequalLifeProjects)).toBe("projectA");
    expect(chosen()).toContain("选择项目 A");
    choiceChange();
    expect(stale()).toBe(zh["ulp.stale"]);
    expect(resultTable()).toEqual(rowsOf(ma45Contrasts.agreesB));
    expect(chosen()).toContain("选择项目 B");
    mendInvestmentB();
    const { agreesA } = ma45Contrasts;
    type(input("investmentB"), agreesA.inputs.investmentB);
    expect(stale()).toBe(zh["ulp.stale"]);
    expect(resultTable()).toEqual(rowsOf(agreesA));
    expect(claims()[1]).toBe("直接比较净现值得出的排序与等额年金相同。");
  });

  it("legal edit: nB 3 (x1) shows only the whole-set rule; ✦ out of scope until mended", async () => {
    await answered();
    breakRule();
    expect(rules()).toEqual([zh["ulp.rule.same_life"]]);
    expect(claims()).toEqual([]);
    expect(panel()).toBeNull();
    expectReblocked("不在本页范围，先修改输入");
    mendRule();
    expect(usable()).toBe(true);
  });
});
