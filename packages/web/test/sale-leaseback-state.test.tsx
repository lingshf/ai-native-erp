// FAMA-88 (D1336): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦ and in
// which order (pending, a result, the whole-set rule, the first field), what is sent, and every
// entry the task lists that makes an answer stale — the choice, each of the six values, loading
// FA-43 — while nothing else does (the business key: the company, the choice and each value's
// validity and normalised value). Also a′'s cases and the legal edits (c, then d, then i). The
// rule with the panel open (r3 → r3s), row i and the loaded path are in -state-paths.
import type {
  SaleLeasebackInput,
  SaleLeasebackNumberField,
} from "@erp/core/contracts/sale-leaseback";
import {
  fa43Contrasts,
  fa43Inputs,
  fa43NotSale,
  fa43SaleLeaseback,
  withFa43,
} from "@erp/core/textbook";
import { fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { businessKey, fieldCodes } from "../src/sale-leaseback/sale-leaseback-form.ts";
import { saleLeasebackZh as zh } from "../src/sale-leaseback/sale-leaseback-labels.ts";
import {
  answered,
  belowFairPrice,
  choose,
  claims,
  collapse,
  expectReblocked,
  explain,
  fill,
  fixReason,
  fractionalPrice,
  input,
  issueOf,
  missingReason,
  open,
  panel,
  resetPage,
  rules,
  sampleButton,
  sentBodies,
  smallRent,
  stale,
  tables,
  tablesOf,
  type,
  usable,
  wholeAssetRent,
} from "./sale-leaseback-support.tsx";

afterEach(resetPage);

/** The business key of company A with `input`. */
const keyOf = (input: SaleLeasebackInput) => businessKey("A", input, fieldCodes(input));
const sample = { inputs: fa43Inputs, expected: fa43SaleLeaseback.expected };
const labels = () => tables().map(([title, rows]) => [title, ...rows.map(([label]) => label)]);

/** Each value with another valid value: the answer becomes stale. */
const changes: [SaleLeasebackNumberField, string][] = [
  ["carryingAmount", "3000000.01"],
  ["fairValue", "5000000.01"],
  ["price", "5400000.01"],
  ["annualRent", "480000.01"],
  ["term", "11"],
  ["discountRate", "5.01"],
];

describe("FAMA-88 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=FA-43");
    const heading = screen.getByRole("heading", { name: zh["slb.results"], level: 3 });
    expect(heading.id).toBe("slb-results");
    expect(heading.textContent).toBe("计算结果");
    expect(heading.parentElement?.classList.contains("slb-head")).toBe(true);
    expect(heading.parentElement?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(explain().getAttribute("aria-label")).toBe("解读售后租回");
    expect(explain().hasAttribute("disabled")).toBe(false);
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason naming 资产账面价值; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(missingReason("carryingAmount"));
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("blocks in order: a result none, the rule out of scope, a field problem before the rule", async () => {
    await open("?sample=FA-43");
    expect(explain().title).toBe("");
    wholeAssetRent();
    expectReblocked(zh["slb.outOfScope"]);
    type(input("term"), "10年");
    expect(rules()).toEqual([]);
    expectReblocked(fixReason("term"));
    type(input("term"), "");
    expectReblocked(missingReason("term"));
    type(input("term"), fa43Inputs.term);
    expectReblocked(zh["slb.outOfScope"]);
    choose("notSale");
    expect(usable()).toBe(true);
  });

  it("sends exactly the seven inputs: no sample, result, claims or company name", async () => {
    const fetcher = await answered();
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "saleLeaseback", input: fa43Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["FA-43", '"status"', '"claims"', '"result"', "rightOfUseAsset", "甲公司"])
      expect(sent).not.toContain(text);
  });

  it.each(changes)("%s → %s marks the answer stale", async (name, value) => {
    await answered();
    type(input(name), value);
    expect(stale()).toBe(zh["slb.stale"]);
    type(input(name), fa43Inputs[name]);
    expect(stale()).toBe("");
  });

  it("the choice to 不属于销售 marks the answer stale; back to 属于销售 it is fresh", async () => {
    await answered();
    choose("notSale");
    expect(stale()).toBe(zh["slb.stale"]);
    choose("sale");
    expect(stale()).toBe("");
  });

  it("loading FA-43 after case c's answer marks it stale; collapsing drops the notice", async () => {
    await answered(() => fill(fa43Contrasts.belowFair.inputs));
    fireEvent.click(sampleButton());
    expect(stale()).toBe(zh["slb.stale"]);
    collapse();
    expect(stale()).toBe("");
  });
});

describe("FAMA-88 ✦ state table: a′ and legal edits", () => {
  it("a′: the key changes for P 5400000 → 5400000.001 (now invalid) but not for 5400000.0 or 05400000", () => {
    const p = keyOf(withFa43({ price: "5400000" }));
    expect(keyOf(withFa43({ price: "5400000.001" }))).not.toBe(p);
    expect(keyOf(withFa43({ price: "5400000.0" }))).toBe(p);
    expect(keyOf(withFa43({ price: "05400000" }))).toBe(p);
    expect(keyOf(fa43Inputs)).toBe(p);
    expect(keyOf(withFa43({ price: "5400000.01" }))).not.toBe(p);
  });

  it("a′: the key is the same for n 10 and 010, and differs by the choice", () => {
    expect(keyOf(withFa43({ term: "010" }))).toBe(keyOf(fa43Inputs));
    expect(keyOf(withFa43({ transfer: "notSale" }))).not.toBe(keyOf(fa43Inputs));
  });

  it.each([
    ["P 5400000 → 5400000.0", "price", "5400000", "5400000.0"],
    ["P 5400000 → 05400000", "price", "5400000", "05400000"],
    ["n 10 → 010", "term", "10", "010"],
  ] as const)("a′: %s is the same valid value: not stale", async (_case, name, from, to) => {
    await answered(() => type(input(name), from));
    const shown = tables();
    type(input(name), to);
    expect(stale()).toBe("");
    expect(tables()).toEqual(shown);
  });

  it("a′: P 5400000 → 5400000.001 is invalid: the panel closes, result hidden", async () => {
    await answered(() => type(input("price"), "5400000"));
    expect(tables()).toEqual(tablesOf(sample));
    fractionalPrice();
    expect(panel()).toBeNull();
    expect(stale()).toBe("");
    expect(issueOf("price")).toBe(zh["slb.issue.invalid"]);
    expect(tables()).toEqual([]);
    expect(explain().title).toBe(fixReason("price"));
  });

  it("legal edits: P 4,600,000 (c), then R 200,000 (d), then 不属于销售 (i); each stale", async () => {
    await answered();
    belowFairPrice();
    expect(stale()).toBe(zh["slb.stale"]);
    expect(tables()).toEqual(tablesOf(fa43Contrasts.belowFair));
    expect(labels()[0]).toContain("加：预付租金（转让价格低于公允价值的部分）");
    expect(labels()[0]).not.toContain("减：额外融资（转让价格高于公允价值的部分）");
    expect(labels()[2]).not.toContain("长期应付款（额外融资）");
    expect(claims()[0]).toBe(
      "转让价格 4,600,000.00 低于资产公允价值，差额 400,000.00 作为预付租金，计入使用权资产；按市场条款计算的租回付款额现值为 4,106,432.77。",
    );
    smallRent();
    expect(tables()).toEqual(tablesOf(fa43Contrasts.belowMostRecognized));
    expect(claims()[1]).toMatch(/^租回部分 [\d,.]+ 低于公允价值的一半，转让给出租人的权利占多数/u);
    choose("notSale");
    expect(stale()).toBe(zh["slb.stale"]);
    const kept = { price: "4600000", annualRent: "200000", transfer: "notSale" } as const;
    expect(tables()).toEqual(
      tablesOf({ inputs: withFa43(kept), expected: fa43NotSale("4600000.00") }),
    );
    expect(claims()).toEqual([
      "转让不属于销售：继续确认该资产，账面价值 3,000,000.00 不变；收到的 4,600,000.00 确认为金融负债。",
      "不终止确认资产，不确认使用权资产，也不确认处置利得。",
    ]);
  });
});
