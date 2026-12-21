// FAMA-78 (D1312): the rest of the ✦ state table — the whole-set rule (x) with the panel open,
// async row i: clearing K (`required`) closes an open panel by itself (D1273 ②, as MA-32) and the
// reason names 执行价格, and the loaded path of A → B → A.
import { cleanup, fireEvent } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { optionValuationZh as zh } from "../src/option-valuation/option-valuation-labels.ts";
import {
  answered,
  clearStrike,
  expectNoReopen,
  expectReblocked,
  explain,
  focusInPanel,
  input,
  mendRate,
  mendStrike,
  missingReason,
  panel,
  rateAtUpMove,
  rules,
  sentBodies,
  switchCompany,
  usable,
  valuation,
} from "./option-valuation-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

describe("FAMA-78 ✦ state table: rule break, cleared K and the loaded path", () => {
  it("x: r 25 with the panel open shows only the rule, closes the panel and returns focus to ✦", async () => {
    await answered();
    focusInPanel();
    rateAtUpMove();
    expect(rules()).toEqual([zh["ov.rule.rate_not_below_up_move"]]);
    expect(valuation()).toEqual([]);
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expectReblocked(zh["ov.outOfScope"]);
    mendRate();
    expect(usable()).toBe(true);
  });

  it("i, click: clearing K closes the open panel, keeps focus and blocks ✦ until mended", async () => {
    await answered();
    input("strikePrice").focus();
    clearStrike();
    expect(valuation()).toEqual([]);
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(input("strikePrice"));
    expectReblocked(missingReason("strikePrice"));
    mendStrike();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
  });

  it("i, Esc: focus in the panel when K is cleared returns to ✦; Esc and Enter reopen nothing", async () => {
    await answered();
    focusInPanel();
    clearStrike();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expect(explain().title).toBe("还缺“执行价格”，填完全部输入即显示结果。");
    expectNoReopen();
    expectReblocked(missingReason("strikePrice"));
  });

  it("loaded path: after an answer, K cleared → company B → A leaves ✦ blocked; click and Enter send nothing", async () => {
    const fetcher = await answered();
    clearStrike();
    switchCompany("BRANCH");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=BRANCH"));
    switchCompany("DEFAULT");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=DEFAULT"));
    expect(valuation()).toEqual([]);
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-expanded")).toBe("false");
    expectReblocked(missingReason("strikePrice"));
    expectNoReopen();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});
