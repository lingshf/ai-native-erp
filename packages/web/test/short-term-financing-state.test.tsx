// FAMA-81 (D1319): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦ and in which
// order, what is sent, and every entry the task lists that makes an answer stale — each of the five
// fields, loading MA-37 — while nothing else does (the business key: the company and each field's
// validity and normalised value). Also a′'s cases and the two legal edits (case a, then case b).
// The rule break, cleared k and the loaded path are in short-term-financing-state-paths.test.tsx.
import type {
  ShortTermFinancingField,
  ShortTermFinancingInput,
} from "@erp/core/contracts/short-term-financing";
import { ma37Contrasts, ma37Inputs, withMa37 } from "@erp/core/textbook";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { businessKey, fieldCodes } from "../src/short-term-financing/short-term-financing-form.ts";
import { shortTermFinancingZh as zh } from "../src/short-term-financing/short-term-financing-labels.ts";
import {
  answered,
  breakRule,
  claims,
  collapse,
  comparison,
  equalCosts,
  expectReblocked,
  explain,
  fill,
  fixReason,
  forgoCheaper,
  fractionalRate,
  input,
  issueOf,
  mendCreditDays,
  mendRate,
  missingReason,
  open,
  panel,
  rules,
  sampleButton,
  sentBodies,
  stale,
  type,
  usable,
  valueAt,
} from "./short-term-financing-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** The business key of company A with `input`. */
const keyOf = (input: ShortTermFinancingInput) => businessKey("A", input, fieldCodes(input));

/** Each field with another valid value: the answer becomes stale. */
const changes: [ShortTermFinancingField, string][] = [
  ["discountRate", "2.01"],
  ["discountDays", "11"],
  ["creditDays", "31"],
  ["loanRate", "12.01"],
  ["compensatingBalance", "20.01"],
];

describe("FAMA-81 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=MA-37");
    const head = screen.getByRole("heading", { name: zh["stf.results"], level: 3 }).parentElement;
    expect(head?.classList.contains("stf-head")).toBe(true);
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(explain().getAttribute("aria-label")).toBe("解读短期筹资决策");
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason naming 现金折扣率; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(missingReason("discountRate"));
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("blocks in order: a result none, the rule out of scope, a field problem before the rule", async () => {
    await open("?sample=MA-37");
    expect(explain().title).toBe("");
    breakRule();
    expectReblocked(zh["stf.outOfScope"]);
    type(input("loanRate"), "12%");
    expect(rules()).toEqual([]);
    expectReblocked(fixReason("loanRate"));
    type(input("loanRate"), "");
    expectReblocked(missingReason("loanRate"));
    type(input("loanRate"), ma37Inputs.loanRate);
    expectReblocked(zh["stf.outOfScope"]);
    mendCreditDays();
    expect(usable()).toBe(true);
  });

  it("sends exactly the five inputs: no sample, result, claims or company name", async () => {
    const fetcher = await answered();
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "shortTermFinancing", input: ma37Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["MA-37", '"status"', '"claims"', '"result"', '"forgoCost"', "甲公司"])
      expect(sent).not.toContain(text);
  });

  it.each(changes)("%s → %s marks the answer stale", async (name, value) => {
    await answered();
    type(input(name), value);
    expect(stale()).toBe(zh["stf.stale"]);
    type(input(name), ma37Inputs[name]);
    expect(stale()).toBe("");
  });

  it("loading MA-37 after case a's answer marks it stale; collapsing drops the notice", async () => {
    await answered(() => fill(ma37Contrasts.forgo.inputs));
    fireEvent.click(sampleButton());
    expect(stale()).toBe(zh["stf.stale"]);
    collapse();
    expect(stale()).toBe("");
  });
});

describe("FAMA-81 ✦ state table: a′ and legal edits", () => {
  it("a′: the key changes for r 12 → 12.001 and N 30 → 30.0 (now invalid) but not for 12.0, 012 or 030", () => {
    const sample = keyOf(ma37Inputs);
    expect(keyOf(withMa37({ loanRate: "12.001" }))).not.toBe(sample);
    expect(keyOf(withMa37({ creditDays: "30.0" }))).not.toBe(sample);
    expect(keyOf(withMa37({ loanRate: "12.0" }))).toBe(sample);
    expect(keyOf(withMa37({ loanRate: "012" }))).toBe(sample);
    expect(keyOf(withMa37({ creditDays: "030" }))).toBe(sample);
  });

  it.each([
    ["r 12 → 12.0", "loanRate", "12.0"],
    ["r 12 → 012", "loanRate", "012"],
    ["N 30 → 030", "creditDays", "030"],
  ] as const)("a′: %s is the same valid value: not stale", async (_case, name, to) => {
    await answered(mendRate);
    type(input(name), to);
    expect(stale()).toBe("");
    expect(comparison()).toHaveLength(3);
  });

  it("a′: r 12 → 12.001 is invalid: the panel closes, result hidden", async () => {
    await answered(mendRate);
    fractionalRate();
    expect(panel()).toBeNull();
    expect(stale()).toBe("");
    expect(issueOf("loanRate")).toBe(zh["stf.issue.invalid"]);
    expect(comparison()).toEqual([]);
    expect(explain().title).toBe(fixReason("loanRate"));
  });

  it("legal edits: d 1 and N 60 (a) turn the claim to forgo; then case b is indifferent", async () => {
    await answered();
    expect(claims()[1]).toBe(
      "放弃现金折扣的成本 36.73% 高于短期借款实际利率 15.00%，按本页口径应借入短期借款，在折扣期内付款享受折扣。",
    );
    forgoCheaper();
    expect(stale()).toBe(zh["stf.stale"]);
    expect(valueAt(0)).toBe(ma37Contrasts.forgo.expected.forgoCost);
    expect(claims()[1]).toBe(
      "放弃现金折扣的成本 7.27% 低于短期借款实际利率 15.00%，按本页口径应放弃折扣，在信用期末付款。",
    );
    type(input("creditDays"), ma37Inputs.creditDays);
    equalCosts();
    expect(stale()).toBe(zh["stf.stale"]);
    expect(valueAt(2)).toBe(ma37Contrasts.equal.expected.effectiveLoanRate);
    expect(claims()[1]).toBe(
      "放弃现金折扣的成本与短期借款实际利率相等，都是 18.18%，按本页口径两种做法成本相同。",
    );
  });
});
