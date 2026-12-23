// FAMA-88 (D1336): the ✦ state table's paths with the panel open. The whole-set rule r3 (R
// 750,000) shows only its text, closes an open panel by itself with focus back on ✦ and blocks it
// with "不在本页范围"; r3s (the choice to 不属于销售) calculates again. Async row i: clearing R
// (`required`) closes an open panel by itself (D1273 ②); with the panel clicked open focus stays
// on the field, with focus in the panel it returns to ✦, whose reason names 年租金（每年年末支付）.
// The loaded path keeps ✦ blocked across a company round trip; the choice's round trip is exact.
import { fa43Contrasts, fa43Inputs, fa43SaleLeaseback } from "@erp/core/textbook";
import { fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { saleLeasebackZh as zh } from "../src/sale-leaseback/sale-leaseback-labels.ts";
import {
  answered,
  choose,
  claims,
  clearRent,
  expectNoReopen,
  expectReblocked,
  explain,
  focusInPanel,
  input,
  mendRent,
  missingReason,
  panel,
  resetPage,
  roundTrip,
  rules,
  sentBodies,
  stale,
  tables,
  tablesOf,
  usable,
  wholeAssetRent,
} from "./sale-leaseback-support.tsx";

afterEach(resetPage);

const sample = { inputs: fa43Inputs, expected: fa43SaleLeaseback.expected };
const rentReason = "还缺“年租金（每年年末支付）”，填完全部输入即显示结果。";

describe("FAMA-88 ✦ state table: the whole-set rule with the panel open", () => {
  it("r3: only the rule text, the panel closes, focus on ✦, blocked out of scope", async () => {
    await answered();
    focusInPanel();
    wholeAssetRent();
    expect(rules()).toEqual([zh["slb.rule.leaseback_whole_asset"]]);
    expect(tables()).toEqual([]);
    expect(claims()).toEqual([]);
    expect(panel()).toBeNull();
    expect(stale()).toBe("");
    expect(document.activeElement).toBe(explain());
    expect(explain().title).toBe(zh["slb.outOfScope"]);
    expectNoReopen();
    expectReblocked(zh["slb.outOfScope"]);
  });

  it("r3 → r3s: the choice to 不属于销售 recovers: result shown, ✦ usable", async () => {
    const fetcher = await answered();
    wholeAssetRent();
    choose("notSale");
    expect(rules()).toEqual([]);
    expect(tables()).toEqual(tablesOf(fa43Contrasts.notSaleHighRent));
    expect(explain().title).toBe("");
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });

  it("the choice's round trip: 不属于销售 and back gives the sample value for value", async () => {
    await answered();
    choose("notSale");
    expect(stale()).toBe(zh["slb.stale"]);
    choose("sale");
    expect(stale()).toBe("");
    expect(tables()).toEqual(tablesOf(sample));
  });
});

describe("FAMA-88 ✦ state table: cleared R and the loaded path", () => {
  it("i, click: clearing R closes the open panel, keeps focus and blocks ✦ until mended", async () => {
    await answered();
    expect(panel()).toBeTruthy();
    input("annualRent").focus();
    clearRent();
    expect(tables()).toEqual([]);
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(input("annualRent"));
    expectReblocked(missingReason("annualRent"));
    expect(explain().title).toBe(rentReason);
    mendRent();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
  });

  it("i, Esc: focus in the panel when R is cleared returns to ✦; Esc and Enter reopen nothing", async () => {
    await answered();
    focusInPanel();
    clearRent();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expect(explain().title).toBe(rentReason);
    expectNoReopen();
    expectReblocked(missingReason("annualRent"));
  });

  it("loaded path: after an answer, R cleared → company B → A leaves ✦ blocked; click and Enter send nothing", async () => {
    const fetcher = await answered();
    clearRent();
    await roundTrip();
    await screen.findByRole("heading", { name: zh["slb.title"], level: 2 });
    expect(tables()).toEqual([]);
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-expanded")).toBe("false");
    expectReblocked(missingReason("annualRent"));
    expectNoReopen();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});
