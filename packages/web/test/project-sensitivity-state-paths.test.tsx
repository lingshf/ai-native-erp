// FAMA-87 (D1332): the rest of the ✦ state table — the whole-set rule (x, r 20) with the panel
// open, async row i: clearing p (`required`) closes an open panel by itself (D1273 ②, as MA-32 and
// MA-37) and the reason names 单价, once with focus in the field (click) and once with focus in
// the panel (Esc), and the loaded path of A → B → A. As FAMA-85's
// convertible-bond-state-paths.test.tsx.
import { cleanup, fireEvent } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { projectSensitivityZh as zh } from "../src/project-sensitivity/project-sensitivity-labels.ts";
import {
  answered,
  breakRule,
  claims,
  clearPrice,
  expectNoReopen,
  expectReblocked,
  explain,
  focusInPanel,
  input,
  mendPrice,
  mendRule,
  missingReason,
  panel,
  rules,
  sentBodies,
  switchCompany,
  tables,
  usable,
} from "./project-sensitivity-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const noTables = () => {
  expect(tables()).toEqual([]);
  expect(claims()).toEqual([]);
};

describe("FAMA-87 ✦ state table: rule break, cleared p and the loaded path", () => {
  it("x: r 20 with the panel open shows only the rule, closes the panel and returns focus to ✦", async () => {
    await answered();
    focusInPanel();
    breakRule();
    expect(rules()).toEqual([zh["pjs.rule.npv_not_positive"]]);
    noTables();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expectReblocked(zh["pjs.outOfScope"]);
    mendRule();
    expect(usable()).toBe(true);
  });

  it("i, click: clearing p closes the open panel, keeps focus and blocks ✦ until mended", async () => {
    await answered();
    input("price").focus();
    clearPrice();
    noTables();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(input("price"));
    expectReblocked(missingReason("price"));
    mendPrice();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
  });

  it("i, Esc: focus in the panel when p is cleared returns to ✦; Esc and Enter reopen nothing", async () => {
    await answered();
    focusInPanel();
    clearPrice();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expect(explain().title).toBe("还缺“单价”，填完全部输入即显示结果。");
    expectNoReopen();
    expectReblocked(missingReason("price"));
  });

  it("loaded path: after an answer, p cleared → company B → A leaves ✦ blocked; click and Enter send nothing", async () => {
    const fetcher = await answered();
    clearPrice();
    switchCompany("BRANCH");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=BRANCH"));
    switchCompany("DEFAULT");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=DEFAULT"));
    noTables();
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-expanded")).toBe("false");
    expectReblocked(missingReason("price"));
    expectNoReopen();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});
