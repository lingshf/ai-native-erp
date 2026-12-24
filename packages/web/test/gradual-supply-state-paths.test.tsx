// FAMA-95 (D1353): the rest of the ✦ state table — the whole-set rule (x1, p 10) with the panel
// open, async row i: clearing Km (`required`) closes an open panel by itself (D1273 ②) and the
// reason names 每次生产准备成本, once with focus in the field (click) and once with focus in the
// panel (Esc), and the loaded path of A → B → A. As FAMA-93's safety-stock-state-paths.test.tsx.
import { cleanup, fireEvent } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { gradualSupplyZh as zh } from "../src/gradual-supply/gradual-supply-labels.ts";
import {
  answered,
  breakRule,
  claims,
  clearSetupCost,
  expectNoReopen,
  expectReblocked,
  explain,
  focusInPanel,
  input,
  mendRule,
  mendSetupCost,
  missingReason,
  panel,
  rules,
  sentBodies,
  switchCompany,
  tables,
  usable,
} from "./gradual-supply-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const noTables = () => {
  expect(tables()).toEqual([]);
  expect(claims()).toEqual([]);
};

describe("FAMA-95 ✦ state table: rule break, cleared Km and the loaded path", () => {
  it("x1: p 10 with the panel open shows only the rule, closes the panel and returns focus to ✦", async () => {
    await answered();
    focusInPanel();
    breakRule();
    expect(rules()).toEqual([zh["gs.rule.output_not_above_usage"]]);
    noTables();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expectReblocked(zh["gs.outOfScope"]);
    mendRule();
    expect(usable()).toBe(true);
  });

  it("i, click: clearing Km closes the open panel, keeps focus and blocks ✦ until mended", async () => {
    await answered();
    input("setupCost").focus();
    clearSetupCost();
    noTables();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(input("setupCost"));
    expectReblocked(missingReason("setupCost"));
    mendSetupCost();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
  });

  it("i, Esc: focus in the panel when Km is cleared returns to ✦; Esc and Enter reopen nothing", async () => {
    await answered();
    focusInPanel();
    clearSetupCost();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expect(explain().title).toBe("还缺“每次生产准备成本”，填完全部输入即显示结果。");
    expectNoReopen();
    expectReblocked(missingReason("setupCost"));
  });

  it("loaded path: after an answer, Km cleared → company B → A leaves ✦ blocked; click and Enter send nothing", async () => {
    const fetcher = await answered();
    clearSetupCost();
    switchCompany("BRANCH");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=BRANCH"));
    switchCompany("DEFAULT");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=DEFAULT"));
    noTables();
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-expanded")).toBe("false");
    expectReblocked(missingReason("setupCost"));
    expectNoReopen();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});
