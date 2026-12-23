// FAMA-89 (D1337): the rest of the ✦ state table — the whole-set rule (x1, D0 2,400,000) with the
// panel open, async row i: clearing I1 (`required`) closes an open panel by itself (D1273 ②) and
// the reason names 本年税后利息费用, once with focus in the field (click) and once with focus in
// the panel (Esc), and the loaded path of A → B → A. As FAMA-87's
// project-sensitivity-state-paths.test.tsx.
import { cleanup, fireEvent } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { managerialStatementAnalysisZh as zh } from "../src/managerial-statement-analysis/managerial-statement-analysis-labels.ts";
import {
  answered,
  breakRule,
  claims,
  clearInterest,
  expectNoReopen,
  expectReblocked,
  explain,
  focusInPanel,
  input,
  mendInterest,
  mendRule,
  missingReason,
  panel,
  rules,
  sentBodies,
  switchCompany,
  tables,
  usable,
} from "./managerial-statement-analysis-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const noTables = () => {
  expect(tables()).toEqual([]);
  expect(claims()).toEqual([]);
};

describe("FAMA-89 ✦ state table: rule break, cleared I1 and the loaded path", () => {
  it("x1: D0 2,400,000 with the panel open shows only the rule, closes the panel and returns focus to ✦", async () => {
    await answered();
    focusInPanel();
    breakRule();
    expect(rules()).toEqual([zh["msa.rule.equity_not_positive"]]);
    noTables();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expectReblocked(zh["msa.outOfScope"]);
    mendRule();
    expect(usable()).toBe(true);
  });

  it("i, click: clearing I1 closes the open panel, keeps focus and blocks ✦ until mended", async () => {
    await answered();
    input("currentInterest").focus();
    clearInterest();
    noTables();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(input("currentInterest"));
    expectReblocked(missingReason("currentInterest"));
    mendInterest();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
  });

  it("i, Esc: focus in the panel when I1 is cleared returns to ✦; Esc and Enter reopen nothing", async () => {
    await answered();
    focusInPanel();
    clearInterest();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expect(explain().title).toBe("还缺“本年税后利息费用”，填完全部输入即显示结果。");
    expectNoReopen();
    expectReblocked(missingReason("currentInterest"));
  });

  it("loaded path: after an answer, I1 cleared → company B → A leaves ✦ blocked; click and Enter send nothing", async () => {
    const fetcher = await answered();
    clearInterest();
    switchCompany("BRANCH");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=BRANCH"));
    switchCompany("DEFAULT");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=DEFAULT"));
    noTables();
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-expanded")).toBe("false");
    expectReblocked(missingReason("currentInterest"));
    expectNoReopen();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});
