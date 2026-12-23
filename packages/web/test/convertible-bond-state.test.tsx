// FAMA-85 (D1327): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦ and in which
// order, what is sent, and every entry the task lists that makes an answer stale — each of the
// twelve fields, loading MA-39 — while nothing else does (the business key: the company and each
// field's validity and normalised value). Also a′'s cases and the legal edits (g 2, case b; R 80,
// case c; n 5, case r1). The cleared R and the loaded path are in
// convertible-bond-state-paths.test.tsx.
import type {
  ConvertibleBondField,
  ConvertibleBondFinancingInput,
} from "@erp/core/contracts/convertible-bond";
import { ma39Contrasts, ma39Inputs, withMa39 } from "@erp/core/textbook";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { businessKey, fieldCodes } from "../src/convertible-bond/convertible-bond-form.ts";
import { convertibleBondZh as zh } from "../src/convertible-bond/convertible-bond-labels.ts";
import {
  answered,
  breakRule,
  claims,
  collapse,
  doubleRatio,
  expectReblocked,
  explain,
  fill,
  financing,
  fixReason,
  input,
  issueOf,
  mendGrowth,
  mendTerm,
  missingReason,
  open,
  panel,
  rules,
  sampleButton,
  sentBodies,
  slowGrowth,
  stale,
  type,
  usable,
  valueAt,
} from "./convertible-bond-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** The business key of company A with `input`. */
const keyOf = (input: ConvertibleBondFinancingInput) => businessKey("A", input, fieldCodes(input));

/** Each field with another valid value that keeps a result: the answer becomes stale. */
const changes: [ConvertibleBondField, string][] = [
  ["faceValue", "1000.01"],
  ["issuePrice", "999.99"],
  ["couponRate", "10.01"],
  ["term", "9"],
  ["conversionRatio", "41"],
  ["sharePrice", "22.01"],
  ["growthRate", "6.01"],
  ["callYear", "7"],
  ["callPrice", "1050.01"],
  ["straightRate", "12.01"],
  ["taxRate", "25.01"],
  ["equityCost", "15.01"],
];

describe("FAMA-85 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=MA-39");
    const head = screen.getByRole("heading", { name: zh["cvb.results"], level: 3 }).parentElement;
    expect(head?.classList.contains("cvb-head")).toBe(true);
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(explain().getAttribute("aria-label")).toBe("解读可转换债券筹资");
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason naming 每张面值; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(missingReason("faceValue"));
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("blocks in order: a result none, the rule out of scope, a field problem before the rule", async () => {
    await open("?sample=MA-39");
    expect(explain().title).toBe("");
    breakRule();
    expectReblocked(zh["cvb.outOfScope"]);
    type(input("conversionRatio"), "40.5");
    expect(rules()).toEqual([]);
    expectReblocked(fixReason("conversionRatio"));
    type(input("conversionRatio"), "");
    expectReblocked(missingReason("conversionRatio"));
    type(input("conversionRatio"), ma39Inputs.conversionRatio);
    expectReblocked(zh["cvb.outOfScope"]);
    mendTerm();
    expect(usable()).toBe(true);
  });

  it("sends exactly the twelve inputs: no sample, result, claims or company name", async () => {
    const fetcher = await answered();
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "convertibleBond", input: ma39Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["MA-39", '"status"', '"claims"', '"result"', '"coupon"', "甲公司"])
      expect(sent).not.toContain(text);
  });

  it.each(changes)("%s → %s marks the answer stale", async (name, value) => {
    await answered();
    type(input(name), value);
    expect(stale()).toBe(zh["cvb.stale"]);
    type(input(name), ma39Inputs[name]);
    expect(stale()).toBe("");
  });

  it("loading MA-39 after case b's answer marks it stale; collapsing drops the notice", async () => {
    await answered(() => fill(ma39Contrasts.redeemed.inputs));
    fireEvent.click(sampleButton());
    expect(stale()).toBe(zh["cvb.stale"]);
    collapse();
    expect(stale()).toBe("");
  });
});

describe("FAMA-85 ✦ state table: a′ and legal edits", () => {
  it("a′: the key changes for g 6 → 6% and k 8 → 8.0 (now invalid) but not for c 10.00, c 010 or n 010", () => {
    const sample = keyOf(ma39Inputs);
    expect(keyOf(withMa39({ growthRate: "6%" }))).not.toBe(sample);
    expect(keyOf(withMa39({ callYear: "8.0" }))).not.toBe(sample);
    expect(keyOf(withMa39({ couponRate: "10.00" }))).toBe(sample);
    expect(keyOf(withMa39({ couponRate: "010" }))).toBe(sample);
    expect(keyOf(withMa39({ term: "010" }))).toBe(sample);
  });

  it.each([
    ["c 10 → 10.00", "couponRate", "10.00"],
    ["c 10 → 010", "couponRate", "010"],
    ["n 10 → 010", "term", "010"],
  ] as const)("a′: %s is the same valid value: not stale", async (_case, name, to) => {
    await answered();
    type(input(name), to);
    expect(stale()).toBe("");
    expect(financing()).toHaveLength(4);
  });

  it.each([
    ["g 6 → 6%", "growthRate", "6%", zh["cvb.issue.invalid"]],
    ["k 8 → 8.0", "callYear", "8.0", zh["cvb.issue.whole"]],
  ] as const)(
    "a′: %s is invalid: the panel closes, result hidden",
    async (_case, name, to, says) => {
      await answered();
      type(input(name), to);
      expect(panel()).toBeNull();
      expect(stale()).toBe("");
      expect(issueOf(name)).toBe(says);
      expect(financing()).toEqual([]);
      expect(explain().title).toBe(fixReason(name));
    },
  );

  it("legal edits: g 2 (b) turns conversion to redeem and the range to tooLow; R 80 (c) to tooHigh", async () => {
    await answered();
    expect(claims().slice(1)).toEqual([
      "第 8 年末转换价值 1,402.59 高于赎回价格 1,050.00，投资者选择转换。",
      "按本页口径，税前筹资成本 13.14% 高于普通债券利率 12.00%、低于税前股权成本 20.00%，在可接受区间内。",
    ]);
    slowGrowth();
    expect(stale()).toBe(zh["cvb.stale"]);
    expect(valueAt(2)).toBe(ma39Contrasts.redeemed.expected.preTaxCost);
    expect(claims().slice(1)).toEqual([
      "第 8 年末转换价值 1,031.06 不高于赎回价格 1,050.00，投资者接受赎回。",
      "按本页口径，税前筹资成本 10.43% 不高于普通债券利率 12.00%，投资者不会购买；需提高票面利率或转换比率。",
    ]);
    mendGrowth();
    doubleRatio();
    expect(stale()).toBe(zh["cvb.stale"]);
    expect(valueAt(2)).toBe(ma39Contrasts.doubleRatio.expected.preTaxCost);
    expect(claims()[2]).toBe(
      "按本页口径，税前筹资成本 20.67% 不低于税前股权成本 20.00%，发行人不会发行；需降低票面利率或转换比率。",
    );
  });

  it("legal edit: n 5 (r1) shows only the whole-set rule; ✦ out of scope until n is mended", async () => {
    await answered();
    breakRule();
    expect(rules()).toEqual(["赎回年份晚于期限，先修改输入"]);
    expect(claims()).toEqual([]);
    expect(panel()).toBeNull();
    expectReblocked("不在本页范围，先修改输入");
    mendTerm();
    expect(usable()).toBe(true);
  });
});
