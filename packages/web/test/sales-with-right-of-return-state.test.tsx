// FAMA-94 (D1352): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦ and in
// which order (pending, a result, the whole-set rule, the first field), what is sent, and every
// entry the task lists that makes an answer stale — each of the six values, loading FA-46 — while
// nothing else does (the business key: the company and each value's validity and normalised
// value). Also a′'s cases and the legal edits (b, f, then x1). The rule with the panel open, row
// i and the loaded path are in -state-paths.
import type {
  SalesWithRightOfReturnField,
  SalesWithRightOfReturnInput,
} from "@erp/core/contracts/sales-with-right-of-return";
import {
  fa46Contrasts,
  fa46Inputs,
  fa46SalesWithRightOfReturn as sample,
  withFa46,
} from "@erp/core/textbook";
import { fireEvent } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  businessKey,
  fieldCodes,
} from "../src/sales-with-right-of-return/sales-with-right-of-return-form.ts";
import { salesWithRightOfReturnZh as zh } from "../src/sales-with-right-of-return/sales-with-right-of-return-labels.ts";
import {
  answered,
  claims,
  collapse,
  commaPrice,
  decimalUnits,
  expectReblocked,
  explain,
  fill,
  fixReason,
  halfUnit,
  higherRate,
  input,
  issueOf,
  mendReturned,
  missingReason,
  moreReturned,
  open,
  overReturned,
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
} from "./sales-with-right-of-return-support.tsx";

afterEach(resetPage);

/** The business key of company DEFAULT with `input`. */
const keyOf = (input: SalesWithRightOfReturnInput) =>
  businessKey("DEFAULT", input, fieldCodes(input));

/** Each value moved to another valid value that breaks no whole-set rule: the answer is stale. */
const changes: [SalesWithRightOfReturnField, string][] = [
  ["quantitySold", "5001"],
  ["unitPrice", "500.01"],
  ["unitCost", "400.01"],
  ["expectedReturnRate", "20.01"],
  ["revisedReturnRate", "15.01"],
  ["unitsReturned", "601"],
];

describe("FAMA-94 ✦ state table", () => {
  it("an empty form blocks a closed ✦ with the reason naming 销售数量（件）; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(missingReason("quantitySold"));
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("blocks in order: a result none, the rule out of scope, a field problem before the rule", async () => {
    await open("?sample=FA-46");
    expect(explain().title).toBe("");
    overReturned();
    expect(rules()).toEqual([zh["swr.rule.returned_exceeds_sold"]]);
    expect(shown()).toContain(zh["swr.rule.returned_exceeds_sold"]);
    expectReblocked(zh["swr.outOfScope"]);
    halfUnit();
    expect(rules()).toEqual([]);
    expectReblocked(fixReason("quantitySold"));
    expect(explain().title).toBe("先修正“销售数量（件）”。");
    type(input("quantitySold"), "");
    expectReblocked(missingReason("quantitySold"));
    type(input("quantitySold"), "5000");
    expectReblocked(zh["swr.outOfScope"]);
    mendReturned();
    expect(usable()).toBe(true);
  });

  it("names the first marked field, even after an earlier empty one", async () => {
    await open("?sample=FA-46");
    type(input("unitPrice"), "");
    type(input("unitsReturned"), "-1");
    expectReblocked(fixReason("unitsReturned"));
    type(input("unitsReturned"), "600");
    expectReblocked("还缺“单位售价”，填完全部输入即显示结果。");
  });

  it("sends exactly the six inputs: no sample, result, claims or company name", async () => {
    const fetcher = await answered();
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "salesWithRightOfReturn", input: fa46Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["FA-46", '"status"', '"claims"', '"result"', "refundLiability", "甲公司"])
      expect(sent).not.toContain(text);
  });

  it.each(changes)("%s → %s marks the answer stale", async (name, value) => {
    await answered();
    type(input(name), value);
    expect(stale()).toBe(zh["swr.stale"]);
    type(input(name), fa46Inputs[name]);
    expect(stale()).toBe("");
  });

  it("loading FA-46 after case a's answer marks it stale; collapsing drops the notice", async () => {
    await answered(() => fill(fa46Contrasts.a?.inputs ?? {}));
    fireEvent.click(sampleButton());
    expect(stale()).toBe(zh["swr.stale"]);
    collapse();
    expect(stale()).toBe("");
  });
});

describe("FAMA-94 ✦ state table: a′ and legal edits", () => {
  it("a′: the key is the same for p 500, 500.00 and 0500 and n 05000; differs when invalid", () => {
    const p = keyOf(withFa46({ unitPrice: "500" }));
    expect(keyOf(withFa46({ unitPrice: "500.00" }))).toBe(p);
    expect(keyOf(withFa46({ unitPrice: "0500" }))).toBe(p);
    expect(keyOf(withFa46({ quantitySold: "05000" }))).toBe(p);
    expect(keyOf(fa46Inputs)).toBe(p);
    expect(keyOf(withFa46({ unitPrice: "5,00" }))).not.toBe(p);
    expect(keyOf(withFa46({ quantitySold: "5000.0" }))).not.toBe(p);
    expect(keyOf(withFa46({ unitPrice: "500.01" }))).not.toBe(p);
  });

  it.each([
    ["p 500 → 500.00", "unitPrice", "500.00"],
    ["p 500 → 0500", "unitPrice", "0500"],
    ["n 5000 → 05000", "quantitySold", "05000"],
  ] as const)("a′: %s is the same valid value: not stale", async (_case, name, to) => {
    await answered();
    const before = tables();
    type(input(name), to);
    expect(stale()).toBe("");
    expect(tables()).toEqual(before);
    expect(panel()).toBeTruthy();
  });

  it.each([
    ["p 500 → 5,00", commaPrice, "unitPrice", zh["swr.issue.invalid"]],
    ["n 5000 → 5000.0", decimalUnits, "quantitySold", zh["swr.issue.whole"]],
  ] as const)(
    "a′: %s is invalid: the panel closes, the result is hidden",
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

  it("legal edits: k 900 (b), then r1 25 (f), then k 5,001 (x1)", async () => {
    await answered();
    moreReturned();
    expect(stale()).toBe(zh["swr.stale"]);
    expect(tables()).toEqual(tablesOf(fa46Contrasts.b ?? sample));
    expect(tables()[0]?.[1][4]).toEqual([zh["swr.row.left"], "−75,000.00", "−60,000.00"]);
    expect(claims()[1]).toMatch(/^实际退货 900 件，多于按 15\.00% 预计的数量/u);
    type(input("unitsReturned"), fa46Inputs.unitsReturned);
    higherRate();
    expect(stale()).toBe(zh["swr.stale"]);
    expect(tables()).toEqual(tablesOf(fa46Contrasts.f ?? sample));
    expect(tables()[0]?.[1][2]).toEqual([zh["swr.row.balance"], "625,000.00", "500,000.00"]);
    expect(claims()[0]).toMatch(/^资产负债表日退货率由 20\.00% 上调为 25\.00%/u);
    type(input("revisedReturnRate"), fa46Inputs.revisedReturnRate);
    overReturned();
    expect(rules()).toEqual([zh["swr.rule.returned_exceeds_sold"]]);
    expect(tables()).toEqual([]);
    expectReblocked(zh["swr.outOfScope"]);
  });
});
