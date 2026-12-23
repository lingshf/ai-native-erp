// FAMA-90 (D1340): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦ and in
// which order (pending, a result, the whole-set rule, the first field), what is sent, and every
// entry the task lists that makes an answer stale — the method, each of the eight values, loading
// FA-44 — while nothing else does (the business key: the company, the method and each value's
// validity and normalised value). Also a′'s cases and the legal edits (c, then a, then x1). The
// rule with the panel open, row i and the loaded path are in -state-paths.
import type {
  VariableConsiderationInput,
  VariableConsiderationNumberField,
} from "@erp/core/contracts/variable-consideration";
import {
  fa44Contrasts,
  fa44Inputs,
  fa44VariableConsideration as sample,
  withFa44,
} from "@erp/core/textbook";
import { fireEvent } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  businessKey,
  fieldCodes,
} from "../src/variable-consideration/variable-consideration-form.ts";
import { variableConsiderationZh as zh } from "../src/variable-consideration/variable-consideration-labels.ts";
import {
  answered,
  brokenSum,
  chooseMethod,
  claims,
  collapse,
  commaConstraint,
  expectReblocked,
  explain,
  fill,
  fixReason,
  input,
  issueOf,
  looseConstraint,
  missingReason,
  mostLikelyMethod,
  negativeProbability,
  open,
  panel,
  resetPage,
  rules,
  sampleButton,
  sentBodies,
  shown,
  stale,
  tables,
  tablesOf,
  type,
  usable,
} from "./variable-consideration-support.tsx";

afterEach(resetPage);

/** The business key of company DEFAULT with `input`. */
const keyOf = (input: VariableConsiderationInput) =>
  businessKey("DEFAULT", input, fieldCodes(input));

/** Each value a valid other value keeps the probabilities at 100%: the answer becomes stale. */
const changes: [VariableConsiderationNumberField, string][] = [
  ["fixedConsideration", "1000000.01"],
  ["amount1", "0.01"],
  ["amount2", "100000.01"],
  ["amount3", "200000.01"],
  ["constraintAmount", "100000.01"],
];

describe("FAMA-90 ✦ state table", () => {
  it("an empty form blocks a closed ✦ with the reason naming 固定对价; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(missingReason("fixedConsideration"));
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("blocks in order: a result none, the rule out of scope, a field problem before the rule", async () => {
    await open("?sample=FA-44");
    expect(explain().title).toBe("");
    type(input("probability1"), "19.99");
    expect(rules()).toEqual([zh["vc.rule.probability_sum"]]);
    expect(shown()).toContain(zh["vc.rule.probability_sum"]);
    expectReblocked(zh["vc.outOfScope"]);
    type(input("probability1"), "12.345");
    expect(rules()).toEqual([]);
    expectReblocked(fixReason("probability1"));
    expect(explain().title).toBe("先修正“可能结果 1 的概率（%）”。");
    type(input("probability1"), "");
    expectReblocked(missingReason("probability1"));
    type(input("probability1"), "19.99");
    expectReblocked(zh["vc.outOfScope"]);
    type(input("probability3"), "50.01");
    expect(usable()).toBe(true);
  });

  it("names the first marked field, even after an earlier empty one", async () => {
    await open("?sample=FA-44");
    type(input("fixedConsideration"), "");
    type(input("probability3"), "-30");
    expectReblocked("先修正“可能结果 3 的概率（%）”。");
    type(input("probability3"), "50");
    expectReblocked("还缺“固定对价”，填完全部输入即显示结果。");
  });

  it("sends exactly the nine inputs: no sample, result, claims or company name", async () => {
    const fetcher = await answered();
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "variableConsideration", input: fa44Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["FA-44", '"status"', '"claims"', '"result"', "transactionPrice", "甲公司"])
      expect(sent).not.toContain(text);
  });

  it.each(changes)("%s → %s marks the answer stale", async (name, value) => {
    await answered();
    type(input(name), value);
    expect(stale()).toBe(zh["vc.stale"]);
    type(input(name), fa44Inputs[name]);
    expect(stale()).toBe("");
  });

  it.each(["probability1", "probability2", "probability3"] as const)(
    "%s: another normalised value changes the business key",
    (name) => {
      const moved = withFa44({ [name]: "25.00" });
      expect(keyOf(moved)).not.toBe(keyOf(fa44Inputs));
      expect(keyOf(withFa44({ [name]: `0${fa44Inputs[name]}` }))).toBe(keyOf(fa44Inputs));
    },
  );

  it("a probability moved alone breaks the sum: the panel closes rather than going stale (d)", async () => {
    await answered();
    type(input("probability1"), fa44Contrasts.d?.inputs.probability1 ?? "");
    expect(panel()).toBeNull();
    expect(stale()).toBe("");
    fill(fa44Contrasts.d?.inputs ?? {});
    expect(tables()).toEqual(tablesOf(fa44Contrasts.d ?? sample));
    expect(panel()).toBeNull();
  });

  it("the method to mostLikely marks the answer stale; back to expectedValue it is fresh", async () => {
    await answered();
    mostLikelyMethod();
    expect(stale()).toBe(zh["vc.stale"]);
    chooseMethod("expectedValue");
    expect(stale()).toBe("");
  });

  it("loading FA-44 after case a's answer marks it stale; collapsing drops the notice", async () => {
    await answered(() => fill(fa44Contrasts.a?.inputs ?? {}));
    fireEvent.click(sampleButton());
    expect(stale()).toBe(zh["vc.stale"]);
    collapse();
    expect(stale()).toBe("");
  });
});

describe("FAMA-90 ✦ state table: a′ and legal edits", () => {
  it("a′: the key is the same for C 100000, 100000.00 and 0100000; differs for 100,000 and p₂ -30", () => {
    const c = keyOf(withFa44({ constraintAmount: "100000" }));
    expect(keyOf(withFa44({ constraintAmount: "100000.00" }))).toBe(c);
    expect(keyOf(withFa44({ constraintAmount: "0100000" }))).toBe(c);
    expect(keyOf(fa44Inputs)).toBe(c);
    expect(keyOf(withFa44({ constraintAmount: "100,000" }))).not.toBe(c);
    expect(keyOf(withFa44({ probability2: "-30" }))).not.toBe(c);
    expect(keyOf(withFa44({ constraintAmount: "100000.01" }))).not.toBe(c);
    expect(keyOf(withFa44({ method: "mostLikely" }))).not.toBe(c);
  });

  it.each([
    ["C 100000 → 100000.00", "100000.00"],
    ["C 100000 → 0100000", "0100000"],
  ] as const)("a′: %s is the same valid value: not stale", async (_case, to) => {
    await answered(() => type(input("constraintAmount"), "100000"));
    const before = tables();
    type(input("constraintAmount"), to);
    expect(stale()).toBe("");
    expect(tables()).toEqual(before);
    expect(panel()).toBeTruthy();
  });

  it.each([
    ["C 100000 → 100,000", commaConstraint, "constraintAmount"],
    ["p₂ 30 → -30", negativeProbability, "probability2"],
  ] as const)(
    "a′: %s is invalid: the panel closes, the result is hidden",
    async (_c, change, name) => {
      await answered(() => type(input("constraintAmount"), "100000"));
      expect(tables()).toEqual(tablesOf(sample));
      change();
      expect(panel()).toBeNull();
      expect(stale()).toBe("");
      expect(issueOf(name)).toBe(zh["vc.issue.invalid"]);
      expect(tables()).toEqual([]);
      expectReblocked(fixReason(name));
    },
  );

  it("legal edits: mostLikely (c), then C 150,000 (a), then p₃ 49.99 (x1)", async () => {
    await answered();
    mostLikelyMethod();
    expect(stale()).toBe(zh["vc.stale"]);
    expect(tables()).toEqual(tablesOf(fa44Contrasts.c ?? sample));
    expect(tables()[1]?.[1][2]).toEqual(["所选估计（最可能发生金额法）", "200,000.00"]);
    expect(tables()[1]?.[1][4]).toEqual([zh["vc.row.constrained"], "100,000.00"]);
    chooseMethod("expectedValue");
    looseConstraint();
    expect(stale()).toBe(zh["vc.stale"]);
    expect(tables()).toEqual(tablesOf(fa44Contrasts.a ?? sample));
    expect(claims()[0]).toBe(
      "估计额 130,000.00 不高于限制上限 150,000.00：全部计入交易价格，交易价格为 1,130,000.00。",
    );
    brokenSum();
    expect(rules()).toEqual([zh["vc.rule.probability_sum"]]);
    expect(tables()).toEqual([]);
    expectReblocked(zh["vc.outOfScope"]);
  });
});
