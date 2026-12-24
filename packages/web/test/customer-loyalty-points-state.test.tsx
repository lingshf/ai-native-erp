// FAMA-92 (D1347): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦ and in
// which order (pending, a result, a whole-set rule, the first field), what is sent, and every
// entry the task lists that makes an answer stale — each of the eight values, loading FA-45 —
// while nothing else does (the business key: the company and each value's validity and normalised
// value). Also a′'s cases and the legal edits (f, b, then x1). A rule with the panel open, row i
// and the loaded path are in -state-paths.
import type {
  CustomerLoyaltyPointsField,
  CustomerLoyaltyPointsInput,
} from "@erp/core/contracts/customer-loyalty-points";
import {
  fa45Contrasts,
  fa45CustomerLoyaltyPoints as sample,
  fa45Inputs,
  withFa45,
} from "@erp/core/textbook";
import { fireEvent } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  businessKey,
  fieldCodes,
} from "../src/customer-loyalty-points/customer-loyalty-points-form.ts";
import { customerLoyaltyPointsZh as zh } from "../src/customer-loyalty-points/customer-loyalty-points-labels.ts";
import {
  allRedeemed,
  answered,
  claims,
  collapse,
  commaPrice,
  decimalPoints,
  expectReblocked,
  explain,
  fill,
  fixReason,
  halfPoint,
  input,
  issueOf,
  missingReason,
  mendExpected,
  open,
  overExpected,
  panel,
  premiumPrice,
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
} from "./customer-loyalty-points-support.tsx";

afterEach(resetPage);

/** The business key of company DEFAULT with `input`. */
const keyOf = (input: CustomerLoyaltyPointsInput) =>
  businessKey("DEFAULT", input, fieldCodes(input));

/** Each value moved to another valid value that breaks no whole-set rule: the answer is stale. */
const changes: [CustomerLoyaltyPointsField, string][] = [
  ["contractPrice", "100000.01"],
  ["goodsStandalonePrice", "100000.01"],
  ["pointsGranted", "10001"],
  ["pointValue", "1.01"],
  ["expectedRedemptionRate", "95.01"],
  ["pointsRedeemed", "4501"],
  ["expectedTotalRedemption", "9501"],
  ["priorPointsRevenue", "0.01"],
];

describe("FAMA-92 ✦ state table", () => {
  it("an empty form blocks a closed ✦ with the reason naming 合同价款; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(missingReason("contractPrice"));
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("blocks in order: a result none, a rule out of scope, a field problem before the rule", async () => {
    await open("?sample=FA-45");
    expect(explain().title).toBe("");
    overExpected();
    expect(rules()).toEqual([zh["clp.rule.expected_exceeds_granted"]]);
    expect(shown()).toContain(zh["clp.rule.expected_exceeds_granted"]);
    expectReblocked(zh["clp.outOfScope"]);
    halfPoint();
    expect(rules()).toEqual([]);
    expectReblocked(fixReason("pointsGranted"));
    expect(explain().title).toBe("先修正“授予积分数”。");
    type(input("pointsGranted"), "");
    expectReblocked(missingReason("pointsGranted"));
    type(input("pointsGranted"), "10000");
    expectReblocked(zh["clp.outOfScope"]);
    mendExpected();
    expect(usable()).toBe(true);
  });

  it("names the first marked field, even after an earlier empty one", async () => {
    await open("?sample=FA-45");
    type(input("contractPrice"), "");
    type(input("priorPointsRevenue"), "-1");
    expectReblocked(fixReason("priorPointsRevenue"));
    type(input("priorPointsRevenue"), "0.00");
    expectReblocked("还缺“合同价款”，填完全部输入即显示结果。");
  });

  it("sends exactly the eight inputs: no sample, result, claims or company name", async () => {
    const fetcher = await answered();
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "customerLoyaltyPoints", input: fa45Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["FA-45", '"status"', '"claims"', '"result"', "pointsAllocated", "甲公司"])
      expect(sent).not.toContain(text);
  });

  it.each(changes)("%s → %s marks the answer stale", async (name, value) => {
    await answered();
    type(input(name), value);
    expect(stale()).toBe(zh["clp.stale"]);
    type(input(name), fa45Inputs[name]);
    expect(stale()).toBe("");
  });

  it("loading FA-45 after case a's answer marks it stale; collapsing drops the notice", async () => {
    await answered(() => fill(fa45Contrasts.a?.inputs ?? {}));
    fireEvent.click(sampleButton());
    expect(stale()).toBe(zh["clp.stale"]);
    collapse();
    expect(stale()).toBe("");
  });
});

describe("FAMA-92 ✦ state table: a′ and legal edits", () => {
  it("a′: the key is the same for P 100000, 100000.00 and 0100000 and N 010000; differs when invalid", () => {
    const p = keyOf(withFa45({ contractPrice: "100000" }));
    expect(keyOf(withFa45({ contractPrice: "100000.00" }))).toBe(p);
    expect(keyOf(withFa45({ contractPrice: "0100000" }))).toBe(p);
    expect(keyOf(withFa45({ pointsGranted: "010000" }))).toBe(p);
    expect(keyOf(fa45Inputs)).toBe(p);
    expect(keyOf(withFa45({ contractPrice: "100,000" }))).not.toBe(p);
    expect(keyOf(withFa45({ pointsGranted: "10000.0" }))).not.toBe(p);
    expect(keyOf(withFa45({ contractPrice: "100000.01" }))).not.toBe(p);
  });

  it.each([
    ["P 100000 → 100000.00", "contractPrice", "100000.00"],
    ["P 100000 → 0100000", "contractPrice", "0100000"],
    ["N 10000 → 010000", "pointsGranted", "010000"],
  ] as const)("a′: %s is the same valid value: not stale", async (_case, name, to) => {
    await answered(() => type(input("contractPrice"), "100000"));
    const before = tables();
    type(input(name), to);
    expect(stale()).toBe("");
    expect(tables()).toEqual(before);
    expect(panel()).toBeTruthy();
  });

  it.each([
    ["P 100000 → 100,000", commaPrice, "contractPrice", zh["clp.issue.invalid"]],
    ["N 10000 → 10000.0", decimalPoints, "pointsGranted", zh["clp.issue.whole"]],
  ] as const)(
    "a′: %s is invalid: the panel closes, the result is hidden",
    async (_c, change, name, issue) => {
      await answered(() => type(input("contractPrice"), "100000"));
      expect(tables()).toEqual(tablesOf(sample));
      change();
      expect(panel()).toBeNull();
      expect(stale()).toBe("");
      expect(issueOf(name)).toBe(issue);
      expect(tables()).toEqual([]);
      expectReblocked(fixReason(name));
    },
  );

  it("legal edits: P 120,000 (f), then R 9,500 (b), then E 10,001 (x1)", async () => {
    await answered();
    premiumPrice();
    expect(stale()).toBe(zh["clp.stale"]);
    expect(tables()).toEqual(tablesOf(fa45Contrasts.f ?? sample));
    expect(tables()[0]?.[1][1]?.[3]).toBe("10,410.96");
    expect(claims()[0]).toMatch(/^合同价款 120,000\.00 高于/u);
    type(input("contractPrice"), fa45Inputs.contractPrice);
    allRedeemed();
    expect(stale()).toBe(zh["clp.stale"]);
    expect(tables()).toEqual(tablesOf(fa45Contrasts.b ?? sample));
    expect(tables()[1]?.[1][5]).toEqual([zh["clp.row.contractLiability"], "0.00"]);
    expect(claims()[1]).toMatch(/^预计兑换的积分已全部兑换/u);
    type(input("pointsRedeemed"), fa45Inputs.pointsRedeemed);
    overExpected();
    expect(rules()).toEqual([zh["clp.rule.expected_exceeds_granted"]]);
    expect(tables()).toEqual([]);
    expectReblocked(zh["clp.outOfScope"]);
  });
});
