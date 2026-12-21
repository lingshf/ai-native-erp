// FAMA-80 (D1316): the rest of the ✦ state table — the whole-set rule (f) with the panel open,
// async row i: clearing b (`required`) closes an open panel by itself (D1273 ②, as MA-32) and the
// reason names 利润留存率（%）, and the loaded path of A → B → A.
import { cleanup, fireEvent } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sustainableGrowthZh as zh } from "../src/sustainable-growth/sustainable-growth-labels.ts";
import {
  answered,
  breakRule,
  clearRetention,
  expectNoReopen,
  expectReblocked,
  explain,
  focusInPanel,
  growth,
  input,
  mendRetention,
  missingReason,
  panel,
  rules,
  sentBodies,
  switchCompany,
  usable,
} from "./sustainable-growth-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

describe("FAMA-80 ✦ state table: rule break, cleared b and the loaded path", () => {
  it("f: PM 50 and b 100 with the panel open shows only the rule, closes the panel and returns focus to ✦", async () => {
    await answered();
    focusInPanel();
    breakRule();
    expect(rules()).toEqual([zh["sg.rule.retained_roe_not_below_one"]]);
    expect(growth()).toEqual([]);
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expectReblocked(zh["sg.outOfScope"]);
    mendRetention();
    expect(usable()).toBe(true);
  });

  it("i, click: clearing b closes the open panel, keeps focus and blocks ✦ until mended", async () => {
    await answered();
    input("retentionRatio").focus();
    clearRetention();
    expect(growth()).toEqual([]);
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(input("retentionRatio"));
    expectReblocked(missingReason("retentionRatio"));
    mendRetention();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
  });

  it("i, Esc: focus in the panel when b is cleared returns to ✦; Esc and Enter reopen nothing", async () => {
    await answered();
    focusInPanel();
    clearRetention();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expect(explain().title).toBe("还缺“利润留存率（%）”，填完全部输入即显示结果。");
    expectNoReopen();
    expectReblocked(missingReason("retentionRatio"));
  });

  it("loaded path: after an answer, b cleared → company B → A leaves ✦ blocked; click and Enter send nothing", async () => {
    const fetcher = await answered();
    clearRetention();
    switchCompany("BRANCH");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=BRANCH"));
    switchCompany("DEFAULT");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=DEFAULT"));
    expect(growth()).toEqual([]);
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-expanded")).toBe("false");
    expectReblocked(missingReason("retentionRatio"));
    expectNoReopen();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});
