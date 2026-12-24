// FAMA-97 (D1362): the rest of the ✦ state table — the whole-set rule (x1, nB 3) with the panel
// open, async row i: clearing IA (`required`) closes an open panel by itself (D1273 ②) and the
// reason names 项目 A 原始投资, once with focus in the field (click) and once with focus in the
// panel (Esc), and the loaded path of A → B → A. As FAMA-95's
// gradual-supply-state-paths.test.tsx.
import { cleanup, fireEvent } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { unequalLifeProjectsZh as zh } from "../src/unequal-life-projects/unequal-life-projects-labels.ts";
import {
  answered,
  breakRule,
  claims,
  clearInvestmentA,
  expectNoReopen,
  expectReblocked,
  explain,
  focusInPanel,
  input,
  mendRule,
  mendInvestmentA,
  missingReason,
  panel,
  rules,
  sentBodies,
  switchCompany,
  tables,
  usable,
} from "./unequal-life-projects-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const noTables = () => {
  expect(tables()).toEqual([]);
  expect(claims()).toEqual([]);
};

describe("FAMA-97 ✦ state table: rule break, cleared IA and the loaded path", () => {
  it("x1: nB 3 with the panel open shows only the rule, closes the panel and returns focus to ✦", async () => {
    await answered();
    focusInPanel();
    breakRule();
    expect(rules()).toEqual([zh["ulp.rule.same_life"]]);
    noTables();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expectReblocked(zh["ulp.outOfScope"]);
    mendRule();
    expect(usable()).toBe(true);
  });

  it("i, click: clearing IA closes the open panel, keeps focus and blocks ✦ until mended", async () => {
    await answered();
    input("investmentA").focus();
    clearInvestmentA();
    noTables();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(input("investmentA"));
    expectReblocked(missingReason("investmentA"));
    mendInvestmentA();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
  });

  it("i, Esc: focus in the panel when IA is cleared returns to ✦; Esc and Enter reopen nothing", async () => {
    await answered();
    focusInPanel();
    clearInvestmentA();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expect(explain().title).toBe("还缺“项目 A 原始投资”，填完全部输入即显示结果。");
    expectNoReopen();
    expectReblocked(missingReason("investmentA"));
  });

  it("loaded path: after an answer, IA cleared → company B → A leaves ✦ blocked; click and Enter send nothing", async () => {
    const fetcher = await answered();
    clearInvestmentA();
    switchCompany("BRANCH");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=BRANCH"));
    switchCompany("DEFAULT");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=DEFAULT"));
    noTables();
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-expanded")).toBe("false");
    expectReblocked(missingReason("investmentA"));
    expectNoReopen();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});
