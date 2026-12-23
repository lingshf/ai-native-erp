// FAMA-84 (D1326): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦ and in
// which order (pending, a result, the whole-set rule, the first field), what is sent, and every
// entry the task lists that makes an answer stale — each of the eight amounts, loading FA-41 —
// while nothing else does (the business key: the company and each amount's validity and
// normalised value). Also a′'s cases and the two legal edits (case a, then case b). The rule with
// the panel open, row i and the loaded path are in defined-benefit-plan-state-paths.test.tsx.
import type {
  DefinedBenefitPlanField,
  DefinedBenefitPlanInput,
} from "@erp/core/contracts/defined-benefit-plan";
import { fa41Contrasts, fa41Inputs, withFa41 } from "@erp/core/textbook";
import { fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { businessKey, fieldCodes } from "../src/defined-benefit-plan/defined-benefit-plan-form.ts";
import { definedBenefitPlanZh as zh } from "../src/defined-benefit-plan/defined-benefit-plan-labels.ts";
import {
  amountsOf,
  answered,
  claims,
  collapse,
  evenAssets,
  expectReblocked,
  explain,
  fill,
  fixReason,
  fractionalAssets,
  fundedAssets,
  gainAssets,
  input,
  issueOf,
  missingReason,
  open,
  panel,
  resetPage,
  rules,
  sampleButton,
  sampleTables,
  sentBodies,
  stale,
  surplusAssets,
  tables,
  tablesOf,
  type,
  usable,
} from "./defined-benefit-plan-support.tsx";

afterEach(resetPage);

/** The business key of company A with `input`. */
const keyOf = (input: DefinedBenefitPlanInput) => businessKey("A", input, fieldCodes(input));

/** Each amount with another valid value: the answer becomes stale. */
const changes: [DefinedBenefitPlanField, string][] = [
  ["openingObligation", "1000.01"],
  ["openingAssets", "800.01"],
  ["discountRate", "5.01"],
  ["currentServiceCost", "120.01"],
  ["contributions", "100.01"],
  ["benefitsPaid", "60.01"],
  ["closingObligation", "1150.01"],
  ["closingAssets", "870.01"],
];

describe("FAMA-84 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=FA-41");
    const heading = screen.getByRole("heading", { name: zh["dbp.results"], level: 3 });
    expect(heading.id).toBe("dbp-results");
    expect(heading.textContent).toBe("计算结果");
    expect(heading.parentElement?.classList.contains("dbp-head")).toBe(true);
    expect(heading.parentElement?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(explain().getAttribute("aria-label")).toBe("解读设定受益计划");
    expect(explain().hasAttribute("disabled")).toBe(false);
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason naming 期初设定受益义务现值; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(missingReason("openingObligation"));
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("blocks in order: a result none, the rule out of scope, a field problem before the rule", async () => {
    await open("?sample=FA-41");
    expect(explain().title).toBe("");
    surplusAssets();
    expectReblocked(zh["dbp.outOfScope"]);
    type(input("currentServiceCost"), "2元");
    expect(rules()).toEqual([]);
    expectReblocked(fixReason("currentServiceCost"));
    type(input("currentServiceCost"), "");
    expectReblocked(missingReason("currentServiceCost"));
    type(input("currentServiceCost"), fa41Inputs.currentServiceCost);
    expectReblocked(zh["dbp.outOfScope"]);
    fundedAssets();
    expect(usable()).toBe(true);
  });

  it("sends exactly the eight inputs: no sample, result, claims or company name", async () => {
    const fetcher = await answered();
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "definedBenefitPlan", input: fa41Inputs });
    const sent = JSON.stringify(body);
    for (const text of [
      "FA-41",
      '"status"',
      '"claims"',
      '"result"',
      "closingNetLiability",
      "甲公司",
    ])
      expect(sent).not.toContain(text);
  });

  it.each(changes)("%s → %s marks the answer stale", async (name, value) => {
    await answered();
    type(input(name), value);
    expect(stale()).toBe(zh["dbp.stale"]);
    type(input(name), fa41Inputs[name]);
    expect(stale()).toBe("");
  });

  it("loading FA-41 after case a's answer marks it stale; collapsing drops the notice", async () => {
    await answered(() => fill(fa41Contrasts.gain.inputs));
    fireEvent.click(sampleButton());
    expect(stale()).toBe(zh["dbp.stale"]);
    collapse();
    expect(stale()).toBe("");
  });
});

describe("FAMA-84 ✦ state table: a′ and legal edits", () => {
  it("a′: the key changes for A1 870 → 870.001 (now invalid) but not for 870.0, 0870 or 870.00", () => {
    const a870 = keyOf(withFa41({ closingAssets: "870" }));
    expect(keyOf(withFa41({ closingAssets: "870.001" }))).not.toBe(a870);
    expect(keyOf(withFa41({ closingAssets: "870.0" }))).toBe(a870);
    expect(keyOf(withFa41({ closingAssets: "0870" }))).toBe(a870);
    expect(keyOf(fa41Inputs)).toBe(a870);
    expect(keyOf(withFa41({ closingObligation: "1150.01" }))).not.toBe(a870);
  });

  it.each([
    ["A1 870 → 870.0", "870.0"],
    ["A1 870 → 0870", "0870"],
  ] as const)("a′: %s is the same valid value: not stale", async (_case, to) => {
    await answered(() => type(input("closingAssets"), "870"));
    type(input("closingAssets"), to);
    expect(stale()).toBe("");
    expect(tables()).toEqual(sampleTables);
  });

  it("a′: A1 870 → 870.001 is invalid: the panel closes, result hidden", async () => {
    await answered(() => type(input("closingAssets"), "870"));
    fractionalAssets();
    expect(panel()).toBeNull();
    expect(stale()).toBe("");
    expect(issueOf("closingAssets")).toBe(zh["dbp.issue.invalid"]);
    expect(tables()).toEqual([[], [], []]);
    expect(explain().title).toBe(fixReason("closingAssets"));
  });

  it("legal edits: A1 930 (a) is a gain; A1 920 (b) is none; both stale", async () => {
    await answered();
    gainAssets();
    expect(stale()).toBe(zh["dbp.stale"]);
    expect(tables()).toEqual(tablesOf(amountsOf(fa41Contrasts.gain)));
    expect(claims()).toEqual([
      "重新计量为利得 10.00，计入其他综合收益，以后不转入损益：义务的精算损失 40.00，计划资产回报比利息收入多 50.00。",
    ]);
    evenAssets();
    expect(stale()).toBe(zh["dbp.stale"]);
    expect(tables()).toEqual(tablesOf(amountsOf(fa41Contrasts.none)));
    expect(claims()).toEqual([
      "重新计量合计为 0.00，其他综合收益不变：义务的精算损失 40.00，计划资产回报比利息收入多 40.00。",
    ]);
  });
});
