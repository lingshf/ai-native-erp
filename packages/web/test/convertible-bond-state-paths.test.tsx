// FAMA-85 (D1327): the rest of the ✦ state table — the whole-set rule (r1) with the panel open,
// async row i: clearing R (`required`) closes an open panel by itself (D1273 ②, as MA-32 and
// MA-37) and the reason names 转换比率（股/张）, once with focus in the field (click) and once with
// focus in the panel (Esc), and the loaded path of A → B → A.
import { cleanup, fireEvent } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { convertibleBondZh as zh } from "../src/convertible-bond/convertible-bond-labels.ts";
import {
  answered,
  breakRule,
  clearRatio,
  expectNoReopen,
  expectReblocked,
  explain,
  financing,
  focusInPanel,
  input,
  mendRatio,
  mendTerm,
  missingReason,
  panel,
  rules,
  sentBodies,
  switchCompany,
  usable,
  years,
} from "./convertible-bond-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const noTables = () => {
  expect(years()).toEqual([]);
  expect(financing()).toEqual([]);
};

describe("FAMA-85 ✦ state table: rule break, cleared R and the loaded path", () => {
  it("r1: n 5 with the panel open shows only the rule, closes the panel and returns focus to ✦", async () => {
    await answered();
    focusInPanel();
    breakRule();
    expect(rules()).toEqual([zh["cvb.rule.call_after_term"]]);
    noTables();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expectReblocked(zh["cvb.outOfScope"]);
    mendTerm();
    expect(usable()).toBe(true);
  });

  it("i, click: clearing R closes the open panel, keeps focus and blocks ✦ until mended", async () => {
    await answered();
    input("conversionRatio").focus();
    clearRatio();
    noTables();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(input("conversionRatio"));
    expectReblocked(missingReason("conversionRatio"));
    mendRatio();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
  });

  it("i, Esc: focus in the panel when R is cleared returns to ✦; Esc and Enter reopen nothing", async () => {
    await answered();
    focusInPanel();
    clearRatio();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expect(explain().title).toBe("还缺“转换比率（股/张）”，填完全部输入即显示结果。");
    expectNoReopen();
    expectReblocked(missingReason("conversionRatio"));
  });

  it("loaded path: after an answer, R cleared → company B → A leaves ✦ blocked; click and Enter send nothing", async () => {
    const fetcher = await answered();
    clearRatio();
    switchCompany("BRANCH");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=BRANCH"));
    switchCompany("DEFAULT");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=DEFAULT"));
    noTables();
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-expanded")).toBe("false");
    expectReblocked(missingReason("conversionRatio"));
    expectNoReopen();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});
