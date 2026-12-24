// FAMA-93 (D1348): the rest of the ✦ state table — the whole-set rule (x1, probability 5 4.99) with
// the panel open, async row i: clearing Ku (`required`) closes an open panel by itself (D1273 ②)
// and the reason names 单位缺货成本, once with focus in the field (click) and once with focus in the
// panel (Esc), and the loaded path of A → B → A. As FAMA-91's
// working-capital-financing-state-paths.test.tsx.
import { cleanup, fireEvent } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { safetyStockZh as zh } from "../src/safety-stock/safety-stock-labels.ts";
import {
  answered,
  breakRule,
  claims,
  clearStockoutCost,
  expectNoReopen,
  expectReblocked,
  explain,
  focusInPanel,
  input,
  mendRule,
  mendStockoutCost,
  missingReason,
  panel,
  rules,
  sentBodies,
  switchCompany,
  tables,
  usable,
} from "./safety-stock-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const noTables = () => {
  expect(tables()).toEqual([]);
  expect(claims()).toEqual([]);
};

describe("FAMA-93 ✦ state table: rule break, cleared Ku and the loaded path", () => {
  it("x1: probability 5 4.99 with the panel open shows only the rule, closes the panel and returns focus to ✦", async () => {
    await answered();
    focusInPanel();
    breakRule();
    expect(rules()).toEqual([zh["ss.rule.probability_sum"]]);
    noTables();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expectReblocked(zh["ss.outOfScope"]);
    mendRule();
    expect(usable()).toBe(true);
  });

  it("i, click: clearing Ku closes the open panel, keeps focus and blocks ✦ until mended", async () => {
    await answered();
    input("stockoutCostPerUnit").focus();
    clearStockoutCost();
    noTables();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(input("stockoutCostPerUnit"));
    expectReblocked(missingReason("stockoutCostPerUnit"));
    mendStockoutCost();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
  });

  it("i, Esc: focus in the panel when Ku is cleared returns to ✦; Esc and Enter reopen nothing", async () => {
    await answered();
    focusInPanel();
    clearStockoutCost();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expect(explain().title).toBe("还缺“单位缺货成本”，填完全部输入即显示结果。");
    expectNoReopen();
    expectReblocked(missingReason("stockoutCostPerUnit"));
  });

  it("loaded path: after an answer, Ku cleared → company B → A leaves ✦ blocked; click and Enter send nothing", async () => {
    const fetcher = await answered();
    clearStockoutCost();
    switchCompany("BRANCH");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=BRANCH"));
    switchCompany("DEFAULT");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=DEFAULT"));
    noTables();
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-expanded")).toBe("false");
    expectReblocked(missingReason("stockoutCostPerUnit"));
    expectNoReopen();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});
