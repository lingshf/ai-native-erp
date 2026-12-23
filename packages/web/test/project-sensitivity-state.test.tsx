// FAMA-87 (D1332): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦ and in which
// order, what is sent, and every entry the task lists that makes an answer stale — each of the
// eight fields, loading MA-40 — while nothing else does (the business key: the company and each
// field's validity and normalised value). Also a′'s cases and the legal edits (v 45, s1; F
// 100,000, s2; r 20, case x). The cleared p and the loaded path are in
// project-sensitivity-state-paths.test.tsx. As FAMA-85's convertible-bond-state.test.tsx.
import type {
  ProjectSensitivityField,
  ProjectSensitivityInput,
} from "@erp/core/contracts/project-sensitivity";
import { ma40Contrasts, ma40Inputs, withMa40 } from "@erp/core/textbook";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { businessKey, fieldCodes } from "../src/project-sensitivity/project-sensitivity-form.ts";
import { projectSensitivityZh as zh } from "../src/project-sensitivity/project-sensitivity-labels.ts";
import {
  answered,
  breakRule,
  claims,
  collapse,
  expectReblocked,
  explain,
  fill,
  fixReason,
  input,
  issueOf,
  lowerCostChange,
  lowerFixedCostChange,
  mendCost,
  mendRule,
  missingReason,
  npv,
  npvOf,
  open,
  panel,
  rules,
  sampleButton,
  sentBodies,
  stale,
  tables,
  type,
  usable,
  valueAt,
} from "./project-sensitivity-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** The business key of company A with `input`. */
const keyOf = (input: ProjectSensitivityInput) => businessKey("A", input, fieldCodes(input));

/** Each field with another valid value that keeps a result: the answer becomes stale. */
const changes: [ProjectSensitivityField, string][] = [
  ["investment", "600000.01"],
  ["life", "6"],
  ["volume", "10001"],
  ["price", "100.01"],
  ["unitVariableCost", "60.01"],
  ["fixedCost", "200000.01"],
  ["taxRate", "25.01"],
  ["discountRate", "10.01"],
];

describe("FAMA-87 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=MA-40");
    const head = screen.getByRole("heading", { name: zh["pjs.results"], level: 3 }).parentElement;
    expect(head?.classList.contains("pjs-head")).toBe(true);
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(explain().getAttribute("aria-label")).toBe("解读投资项目敏感分析");
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason naming 初始投资; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(missingReason("investment"));
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("blocks in order: a result none, the rule out of scope, a field problem before the rule", async () => {
    await open("?sample=MA-40");
    expect(explain().title).toBe("");
    breakRule();
    expectReblocked(zh["pjs.outOfScope"]);
    type(input("volume"), "100.5");
    expect(rules()).toEqual([]);
    expectReblocked(fixReason("volume"));
    type(input("volume"), "");
    expectReblocked(missingReason("volume"));
    type(input("volume"), ma40Inputs.volume);
    expectReblocked(zh["pjs.outOfScope"]);
    mendRule();
    expect(usable()).toBe(true);
  });

  it("sends exactly the eight inputs: no sample, result, claims or company name", async () => {
    const fetcher = await answered();
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "projectSensitivity", input: ma40Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["MA-40", '"status"', '"claims"', '"result"', '"variables"', "甲公司"])
      expect(sent).not.toContain(text);
  });

  it.each(changes)("%s → %s marks the answer stale", async (name, value) => {
    await answered();
    type(input(name), value);
    expect(stale()).toBe(zh["pjs.stale"]);
    expect(npv()).toHaveLength(7);
    type(input(name), ma40Inputs[name]);
    expect(stale()).toBe("");
  });

  it("loading MA-40 after case b's answer marks it stale; collapsing drops the notice", async () => {
    await answered(() => fill(ma40Contrasts.volumeNext.inputs));
    fireEvent.click(sampleButton());
    expect(stale()).toBe(zh["pjs.stale"]);
    collapse();
    expect(stale()).toBe("");
  });
});

describe("FAMA-87 ✦ state table: a′ and legal edits", () => {
  it("a′: the key changes for T 25 → 25% and n 5 → 5.0 (now invalid) but not for p 100.00, p 0100 or Q 010000", () => {
    const sample = keyOf(ma40Inputs);
    expect(keyOf(withMa40({ taxRate: "25%" }))).not.toBe(sample);
    expect(keyOf(withMa40({ life: "5.0" }))).not.toBe(sample);
    expect(keyOf(withMa40({ price: "100.00" }))).toBe(sample);
    expect(keyOf(withMa40({ price: "0100" }))).toBe(sample);
    expect(keyOf(withMa40({ volume: "010000" }))).toBe(sample);
  });

  it.each([
    ["p 100 → 100.00", "price", "100.00"],
    ["p 100 → 0100", "price", "0100"],
    ["Q 10000 → 010000", "volume", "010000"],
  ] as const)("a′: %s is the same valid value: not stale", async (_case, name, to) => {
    await answered();
    type(input(name), to);
    expect(stale()).toBe("");
    expect(npv()).toHaveLength(7);
  });

  it.each([
    ["T 25 → 25%", "taxRate", "25%", zh["pjs.issue.invalid"]],
    ["n 5 → 5.0", "life", "5.0", zh["pjs.issue.whole"]],
  ] as const)(
    "a′: %s is invalid: the panel closes, result hidden",
    async (_case, name, to, says) => {
      await answered();
      type(input(name), to);
      expect(panel()).toBeNull();
      expect(stale()).toBe("");
      expect(issueOf(name)).toBe(says);
      expect(tables()).toEqual([]);
      expect(explain().title).toBe(fixReason(name));
    },
  );

  it("legal edits: v 45 (s1) turns both claims; F 100,000 (s2) only adverseTen", async () => {
    await answered();
    expect(claims().slice(2)).toEqual([
      "其次是单位变动成本（敏感系数 -20.72）：单位变动成本 60.00 高于单位边际贡献 40.00。",
      "按本页口径，单价、销量、单位变动成本单独不利变动 10% 就会使净现值不为正。",
    ]);
    lowerCostChange();
    expect(stale()).toBe(zh["pjs.stale"]);
    expect(valueAt(6)).toBe(npvOf(ma40Contrasts.lowerCost));
    expect(claims().slice(2)).toEqual([
      "其次是销量（敏感系数 3.07）：单位边际贡献 55.00 高于单位变动成本 45.00。",
      "按本页口径，各变量单独不利变动 10%，净现值仍为正。",
    ]);
    mendCost();
    lowerFixedCostChange();
    expect(stale()).toBe(zh["pjs.stale"]);
    expect(valueAt(6)).toBe(npvOf(ma40Contrasts.lowerFixedCost));
    expect(claims().slice(2)).toEqual([
      "其次是单位变动成本（敏感系数 -4.65）：单位变动成本 60.00 高于单位边际贡献 40.00。",
      "按本页口径，各变量单独不利变动 10%，净现值仍为正。",
    ]);
  });

  it("legal edit: r 20 (x) shows only the whole-set rule; ✦ out of scope until r is mended", async () => {
    await answered();
    breakRule();
    expect(rules()).toEqual(["净现值不为正，敏感分析没有意义，先修改输入"]);
    expect(claims()).toEqual([]);
    expect(panel()).toBeNull();
    expectReblocked("不在本页范围，先修改输入");
    mendRule();
    expect(usable()).toBe(true);
  });
});
