// FAMA-81 (D1319): the rest of the ✦ state table — the whole-set rule (e) with the panel open,
// async row i: clearing k (`required`) closes an open panel by itself (D1273 ②, as MA-32) and the
// reason names 补偿性余额比例（%）, and the loaded path of A → B → A.
import { cleanup, fireEvent } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { shortTermFinancingZh as zh } from "../src/short-term-financing/short-term-financing-labels.ts";
import {
  answered,
  breakRule,
  clearBalance,
  comparison,
  expectNoReopen,
  expectReblocked,
  explain,
  focusInPanel,
  input,
  mendBalance,
  mendCreditDays,
  missingReason,
  panel,
  rules,
  sentBodies,
  switchCompany,
  usable,
} from "./short-term-financing-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

describe("FAMA-81 ✦ state table: rule break, cleared k and the loaded path", () => {
  it("e: N 10 with the panel open shows only the rule, closes the panel and returns focus to ✦", async () => {
    await answered();
    focusInPanel();
    breakRule();
    expect(rules()).toEqual([zh["stf.rule.credit_not_after_discount"]]);
    expect(comparison()).toEqual([]);
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expectReblocked(zh["stf.outOfScope"]);
    mendCreditDays();
    expect(usable()).toBe(true);
  });

  it("i, click: clearing k closes the open panel, keeps focus and blocks ✦ until mended", async () => {
    await answered();
    input("compensatingBalance").focus();
    clearBalance();
    expect(comparison()).toEqual([]);
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(input("compensatingBalance"));
    expectReblocked(missingReason("compensatingBalance"));
    mendBalance();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
  });

  it("i, Esc: focus in the panel when k is cleared returns to ✦; Esc and Enter reopen nothing", async () => {
    await answered();
    focusInPanel();
    clearBalance();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expect(explain().title).toBe("还缺“补偿性余额比例（%）”，填完全部输入即显示结果。");
    expectNoReopen();
    expectReblocked(missingReason("compensatingBalance"));
  });

  it("loaded path: after an answer, k cleared → company B → A leaves ✦ blocked; click and Enter send nothing", async () => {
    const fetcher = await answered();
    clearBalance();
    switchCompany("BRANCH");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=BRANCH"));
    switchCompany("DEFAULT");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=DEFAULT"));
    expect(comparison()).toEqual([]);
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-expanded")).toBe("false");
    expectReblocked(missingReason("compensatingBalance"));
    expectNoReopen();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});
