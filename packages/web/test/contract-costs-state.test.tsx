// FAMA-96 (D1361): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦ and in
// which order (pending, a result, the whole-set rule, the first field), what is sent, and every
// entry the task lists that makes an answer stale — each of the eight values, loading FA-47 —
// while nothing else does (the business key: the company and each value's validity and normalised
// value). Also a′'s cases and the legal edits (b, c, then x1). The rule with the panel open, row
// i and the loaded path are in -state-paths.
import type { ContractCostsField, ContractCostsInput } from "@erp/core/contracts/contract-costs";
import {
  fa47ContractCosts as sample,
  fa47Contrasts,
  fa47Inputs,
  withFa47,
} from "@erp/core/textbook";
import { fireEvent } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { businessKey, fieldCodes } from "../src/contract-costs/contract-costs-form.ts";
import { contractCostsZh as zh } from "../src/contract-costs/contract-costs-labels.ts";
import {
  answered,
  claims,
  collapse,
  commaConsideration,
  decimalMonths,
  expectReblocked,
  explain,
  fill,
  fixReason,
  fullImpairment,
  halfMonth,
  input,
  issueOf,
  mendElapsed,
  missingReason,
  open,
  overElapsed,
  panel,
  resetPage,
  rules,
  sampleButton,
  sentBodies,
  shortPeriod,
  shown,
  stale,
  tables,
  tablesOf,
  type,
  usable,
} from "./contract-costs-support.tsx";

afterEach(resetPage);

/** The business key of company DEFAULT with `input`. */
const keyOf = (input: ContractCostsInput) => businessKey("DEFAULT", input, fieldCodes(input));

/** Each value moved to another valid value that breaks no whole-set rule: the answer is stale. */
const changes: [ContractCostsField, string][] = [
  ["incrementalCost", "120000.01"],
  ["otherAcquisitionCost", "25000.01"],
  ["qualifyingFulfilmentCost", "360000.01"],
  ["otherFulfilmentCost", "50000.01"],
  ["amortisationMonths", "61"],
  ["elapsedMonths", "13"],
  ["remainingConsideration", "1000000.01"],
  ["costsToCome", "700000.01"],
];

describe("FAMA-96 ✦ state table", () => {
  it("an empty form blocks a closed ✦, naming 增量取得成本; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(missingReason("incrementalCost"));
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("blocks in order: result none, rule out of scope, a field before the rule", async () => {
    await open("?sample=FA-47");
    expect(explain().title).toBe("");
    overElapsed();
    expect(rules()).toEqual([zh["ccs.rule.elapsed_exceeds_period"]]);
    expect(shown()).toContain(zh["ccs.rule.elapsed_exceeds_period"]);
    expectReblocked(zh["ccs.outOfScope"]);
    halfMonth();
    expect(rules()).toEqual([]);
    expectReblocked(fixReason("amortisationMonths"));
    expect(explain().title).toBe("先修正“摊销期（月）”。");
    type(input("amortisationMonths"), "");
    expectReblocked(missingReason("amortisationMonths"));
    type(input("amortisationMonths"), "60");
    expectReblocked(zh["ccs.outOfScope"]);
    mendElapsed();
    expect(usable()).toBe(true);
  });

  it("names the first marked field, even after an earlier empty one", async () => {
    await open("?sample=FA-47");
    type(input("otherAcquisitionCost"), "");
    type(input("costsToCome"), "-1");
    expectReblocked(fixReason("costsToCome"));
    type(input("costsToCome"), "700000");
    expectReblocked("还缺“其他取得支出”，填完全部输入即显示结果。");
  });

  it("sends exactly the eight inputs: no sample, result, claims or company name", async () => {
    const fetcher = await answered();
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "contractCosts", input: fa47Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["FA-47", '"status"', '"claims"', '"result"', "carryingTotal", "甲公司"])
      expect(sent).not.toContain(text);
  });

  it.each(changes)("%s → %s marks the answer stale", async (name, value) => {
    await answered();
    type(input(name), value);
    expect(stale()).toBe(zh["ccs.stale"]);
    type(input(name), fa47Inputs[name]);
    expect(stale()).toBe("");
  });

  it("loading FA-47 after case a's answer marks it stale; collapsing drops it", async () => {
    await answered(() => fill(fa47Contrasts.a?.inputs ?? {}));
    fireEvent.click(sampleButton());
    expect(stale()).toBe(zh["ccs.stale"]);
    collapse();
    expect(stale()).toBe("");
  });
});

describe("FAMA-96 ✦ state table: a′ and legal edits", () => {
  it("a′: one key for A1 120000, 120000.00, 0120000 and T 060; else another", () => {
    const key = keyOf(withFa47({ incrementalCost: "120000" }));
    expect(keyOf(withFa47({ incrementalCost: "120000.00" }))).toBe(key);
    expect(keyOf(withFa47({ incrementalCost: "0120000" }))).toBe(key);
    expect(keyOf(withFa47({ amortisationMonths: "060" }))).toBe(key);
    expect(keyOf(fa47Inputs)).toBe(key);
    expect(keyOf(withFa47({ remainingConsideration: "1,000,000" }))).not.toBe(key);
    expect(keyOf(withFa47({ amortisationMonths: "60.0" }))).not.toBe(key);
    expect(keyOf(withFa47({ incrementalCost: "120000.01" }))).not.toBe(key);
  });

  it.each([
    ["A1 120000 → 120000.00", "incrementalCost", "120000.00"],
    ["A1 120000 → 0120000", "incrementalCost", "0120000"],
    ["T 60 → 060", "amortisationMonths", "060"],
  ] as const)("a′: %s is the same valid value: not stale", async (_case, name, to) => {
    await answered();
    const before = tables();
    type(input(name), to);
    expect(stale()).toBe("");
    expect(tables()).toEqual(before);
    expect(panel()).toBeTruthy();
  });

  it.each([
    [
      "R 1000000 → 1,000,000",
      commaConsideration,
      "remainingConsideration",
      zh["ccs.issue.invalid"],
    ],
    ["T 60 → 60.0", decimalMonths, "amortisationMonths", zh["ccs.issue.whole"]],
  ] as const)(
    "a′: %s is a different (invalid) key: the panel closes, the result is hidden",
    async (_c, change, name, issue) => {
      await answered();
      expect(tables()).toEqual(tablesOf(sample));
      change();
      expect(panel()).toBeNull();
      expect(stale()).toBe("");
      expect(issueOf(name)).toBe(issue);
      expect(tables()).toEqual([]);
      expectReblocked(fixReason(name));
    },
  );

  it("legal edits: E 1,000,000 (b, full), T 12 and m 6 (c, applied), m 61 (x1)", async () => {
    await answered();
    fullImpairment();
    expect(stale()).toBe(zh["ccs.stale"]);
    expect(tables()).toEqual(tablesOf(fa47Contrasts.b ?? sample));
    expect(tables()[1]?.[1][4]).toEqual([zh["ccs.row.impairmentLoss"], "384,000.00"]);
    expect(claims()[1]).toMatch(/^剩余对价 1,000,000\.00 不超过估计将要发生的成本/u);
    type(input("costsToCome"), fa47Inputs.costsToCome);
    shortPeriod();
    expect(stale()).toBe(zh["ccs.stale"]);
    expect(tables()).toEqual(tablesOf(fa47Contrasts.c ?? sample));
    expect(tables()[0]?.[1][2]).toEqual([zh["ccs.row.asset"], "0.00", "360,000.00"]);
    expect(claims()[0]).toMatch(
      /^摊销期 12 个月，不超过一年：增量取得成本 120,000\.00 采用简化处理/u,
    );
    type(input("amortisationMonths"), fa47Inputs.amortisationMonths);
    overElapsed();
    expect(rules()).toEqual([zh["ccs.rule.elapsed_exceeds_period"]]);
    expect(tables()).toEqual([]);
    expectReblocked(zh["ccs.outOfScope"]);
  });
});
