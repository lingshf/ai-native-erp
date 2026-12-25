// FAMA-98 (D1364): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦ and in
// which order (pending, a result, the first field; FA-48 has no whole-set rule), what is sent,
// and every entry that makes an answer stale — each of the four values, the timing radio
// included, and loading FA-48 — while nothing else does (the business key: the company and each
// value's validity and normalised value). Also a′'s cases and the legal edits (b, c, then a).
// Row i and the loaded path are in -state-paths.
import type {
  SignificantFinancingField,
  SignificantFinancingInput,
} from "@erp/core/contracts/significant-financing";
import {
  type Fa48Change,
  fa48Contrasts,
  fa48Inputs,
  fa48SignificantFinancing as sample,
  withFa48,
} from "@erp/core/textbook";
import { fireEvent } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  businessKey,
  fieldCodes,
} from "../src/significant-financing/significant-financing-form.ts";
import { significantFinancingZh as zh } from "../src/significant-financing/significant-financing-labels.ts";
import {
  answered,
  choose,
  collapse,
  commaConsideration,
  expectReblocked,
  explain,
  fill,
  fixReason,
  halfYear,
  heads,
  input,
  issueOf,
  missingReason,
  noFinancing,
  open,
  panel,
  radio,
  resetPage,
  sampleButton,
  scheduleHeads,
  sentBodies,
  stale,
  tables,
  tablesOf,
  toAdvance,
  type,
  usable,
  zeroRate,
} from "./significant-financing-support.tsx";

afterEach(resetPage);

/** The business key of company DEFAULT with the sample changed by `change`. */
function keyOf(change: Fa48Change) {
  const input = withFa48(change) as SignificantFinancingInput;
  return businessKey("DEFAULT", input, fieldCodes(input));
}

/** Each value moved to another valid value: the answer is stale. */
const changes: [SignificantFinancingField, string][] = [
  ["timing", "advance"],
  ["consideration", "1210000.01"],
  ["years", "3"],
  ["discountRate", "10.01"],
];

describe("FAMA-98 ✦ state table", () => {
  it("an empty form blocks a closed ✦, naming 合同对价; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(missingReason("consideration"));
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("blocks in order: result none, a marked field, then an empty one", async () => {
    await open("?sample=FA-48");
    expect(explain().title).toBe("");
    halfYear();
    expectReblocked(fixReason("years"));
    expect(explain().title).toBe("先修正“间隔年数”。");
    type(input("years"), "");
    expectReblocked(missingReason("years"));
    type(input("years"), "2");
    expect(usable()).toBe(true);
  });

  it("names the first marked field, even after an earlier empty one", async () => {
    await open("?sample=FA-48");
    type(input("consideration"), "");
    type(input("discountRate"), "-1");
    expectReblocked(fixReason("discountRate"));
    type(input("discountRate"), "10");
    expectReblocked("还缺“合同对价”，填完全部输入即显示结果。");
  });

  it("sends exactly the four inputs: no sample, result, claims or company name", async () => {
    const fetcher = await answered();
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "significantFinancing", input: fa48Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["FA-48", '"status"', '"claims"', '"result"', "transactionPrice", "甲公司"])
      expect(sent).not.toContain(text);
  });

  it.each(changes)("%s → %s marks the answer stale", async (name, value) => {
    await answered();
    fill({ [name]: value } as Fa48Change);
    expect(stale()).toBe(zh["sfc.stale"]);
    fill({ [name]: fa48Inputs[name] } as Fa48Change);
    expect(stale()).toBe("");
  });

  it("loading FA-48 after case a's answer marks it stale; collapsing drops it", async () => {
    await answered(toAdvance);
    fireEvent.click(sampleButton());
    expect(radio("deferred").checked).toBe(true);
    expect(stale()).toBe(zh["sfc.stale"]);
    collapse();
    expect(stale()).toBe("");
  });
});

describe("FAMA-98 ✦ state table: a′ and legal edits", () => {
  it("a′: one key for K 1210000, 1210000.00, 01210000, n 02 and r 10.00; else another", () => {
    const key = keyOf({});
    expect(keyOf({ consideration: "1210000.00" })).toBe(key);
    expect(keyOf({ consideration: "01210000" })).toBe(key);
    expect(keyOf({ years: "02" })).toBe(key);
    expect(keyOf({ discountRate: "10.00" })).toBe(key);
    expect(keyOf({ consideration: "1,210,000" })).not.toBe(key);
    expect(keyOf({ years: "2.5" })).not.toBe(key);
    expect(keyOf({ consideration: "1210000.01" })).not.toBe(key);
    expect(keyOf({ timing: "advance" })).not.toBe(key);
  });

  it.each([
    ["K 1210000 → 1210000.00", "consideration", "1210000.00"],
    ["K 1210000 → 01210000", "consideration", "01210000"],
    ["n 2 → 02", "years", "02"],
    ["r 10 → 10.00", "discountRate", "10.00"],
  ] as const)("a′: %s is the same valid value: not stale", async (_case, name, to) => {
    await answered();
    const before = tables();
    type(input(name), to);
    expect(stale()).toBe("");
    expect(tables()).toEqual(before);
    expect(panel()).toBeTruthy();
  });

  it("a′: clicking the already chosen 延期收款 changes nothing: not stale", async () => {
    await answered();
    choose("deferred");
    expect(stale()).toBe("");
    expect(tables()).toEqual(tablesOf(sample));
    expect(panel()).toBeTruthy();
  });

  it.each([
    ["K 1210000 → 1,210,000", commaConsideration, "consideration", zh["sfc.issue.invalid"]],
    ["n 2 → 2.5", halfYear, "years", zh["sfc.issue.whole"]],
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

  it("legal edits: n 1 (b, expedient), r 0 (c, no interest), advance K 1,000,000 (a)", async () => {
    await answered();
    noFinancing();
    expect(stale()).toBe(zh["sfc.stale"]);
    expect(tables()).toEqual(tablesOf(fa48Contrasts.b ?? sample));
    type(input("years"), fa48Inputs.years);
    zeroRate();
    expect(stale()).toBe(zh["sfc.stale"]);
    expect(tables()).toEqual(tablesOf(fa48Contrasts.c ?? sample));
    type(input("discountRate"), fa48Inputs.discountRate);
    toAdvance();
    expect(stale()).toBe(zh["sfc.stale"]);
    expect(tables()).toEqual(tablesOf(fa48Contrasts.a ?? sample));
    expect(heads()[1]).toEqual(scheduleHeads("advance"));
    expect(usable()).toBe(true);
  });
});
