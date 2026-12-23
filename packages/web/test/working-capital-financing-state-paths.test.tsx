// FAMA-91 (D1341): the rest of the ✦ state table — the whole-set rule (x1, LA 7,500,000.01) with
// the panel open, async row i: clearing EQ (`required`) closes an open panel by itself (D1273 ②)
// and the reason names 股东权益, once with focus in the field (click) and once with focus in the
// panel (Esc), and the loaded path of A → B → A. As FAMA-89's
// managerial-statement-analysis-state-paths.test.tsx.
import { cleanup, fireEvent } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { workingCapitalFinancingZh as zh } from "../src/working-capital-financing/working-capital-financing-labels.ts";
import {
  answered,
  breakRule,
  claims,
  clearEquity,
  expectNoReopen,
  expectReblocked,
  explain,
  focusInPanel,
  input,
  mendEquity,
  mendRule,
  missingReason,
  panel,
  rules,
  sentBodies,
  switchCompany,
  tables,
  usable,
} from "./working-capital-financing-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const noTables = () => {
  expect(tables()).toEqual([]);
  expect(claims()).toEqual([]);
};

describe("FAMA-91 ✦ state table: rule break, cleared EQ and the loaded path", () => {
  it("x1: LA 7,500,000.01 with the panel open shows only the rule, closes the panel and returns focus to ✦", async () => {
    await answered();
    focusInPanel();
    breakRule();
    expect(rules()).toEqual([zh["wcf.rule.long_term_assets_not_covered"]]);
    noTables();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expectReblocked(zh["wcf.outOfScope"]);
    mendRule();
    expect(usable()).toBe(true);
  });

  it("i, click: clearing EQ closes the open panel, keeps focus and blocks ✦ until mended", async () => {
    await answered();
    input("equity").focus();
    clearEquity();
    noTables();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(input("equity"));
    expectReblocked(missingReason("equity"));
    mendEquity();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
  });

  it("i, Esc: focus in the panel when EQ is cleared returns to ✦; Esc and Enter reopen nothing", async () => {
    await answered();
    focusInPanel();
    clearEquity();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expect(explain().title).toBe("还缺“股东权益”，填完全部输入即显示结果。");
    expectNoReopen();
    expectReblocked(missingReason("equity"));
  });

  it("loaded path: after an answer, EQ cleared → company B → A leaves ✦ blocked; click and Enter send nothing", async () => {
    const fetcher = await answered();
    clearEquity();
    switchCompany("BRANCH");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=BRANCH"));
    switchCompany("DEFAULT");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=DEFAULT"));
    noTables();
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-expanded")).toBe("false");
    expectReblocked(missingReason("equity"));
    expectNoReopen();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});
