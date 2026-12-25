// FAMA-99 (D1365): the rest of the ✦ state table — the whole-set rule (x1, Rm 6) with the panel
// open, async row i: clearing EBIT (`required`) closes an open panel by itself (D1273 ②) and the
// reason names 息税前利润 EBIT, once with focus in the field (click) and once with focus in the
// panel (Esc), and the loaded path of A → B → A. As FAMA-97's
// unequal-life-projects-state-paths.test.tsx.
import { cleanup, fireEvent } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { capitalStructureZh as zh } from "../src/capital-structure/capital-structure-labels.ts";
import {
  answered,
  breakRule,
  claims,
  clearEbit,
  expectNoReopen,
  expectReblocked,
  explain,
  focusInPanel,
  input,
  mendEbit,
  mendRule,
  missingReason,
  panel,
  rules,
  sentBodies,
  switchCompany,
  tables,
  usable,
} from "./capital-structure-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const noTables = () => {
  expect(tables()).toEqual([]);
  expect(claims()).toEqual([]);
};

describe("FAMA-99 ✦ state table: rule break, cleared EBIT and the loaded path", () => {
  it("x1: Rm 6 with the panel open shows only the rule, closes the panel and returns focus to ✦", async () => {
    await answered();
    focusInPanel();
    breakRule();
    expect(rules()).toEqual([zh["csd.rule.market_not_above_risk_free"]]);
    noTables();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expectReblocked(zh["csd.outOfScope"]);
    mendRule();
    expect(usable()).toBe(true);
  });

  it("i, click: clearing EBIT closes the open panel, keeps focus and blocks ✦ until mended", async () => {
    await answered();
    input("ebit").focus();
    clearEbit();
    noTables();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(input("ebit"));
    expectReblocked(missingReason("ebit"));
    mendEbit();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
  });

  it("i, Esc: focus in the panel when EBIT is cleared returns to ✦; Esc and Enter reopen nothing", async () => {
    await answered();
    focusInPanel();
    clearEbit();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expect(explain().title).toBe("还缺“息税前利润 EBIT”，填完全部输入即显示结果。");
    expectNoReopen();
    expectReblocked(missingReason("ebit"));
  });

  it("loaded path: after an answer, EBIT cleared → company B → A leaves ✦ blocked; click and Enter send nothing", async () => {
    const fetcher = await answered();
    clearEbit();
    switchCompany("BRANCH");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=BRANCH"));
    switchCompany("DEFAULT");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=DEFAULT"));
    noTables();
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-expanded")).toBe("false");
    expectReblocked(missingReason("ebit"));
    expectNoReopen();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});
