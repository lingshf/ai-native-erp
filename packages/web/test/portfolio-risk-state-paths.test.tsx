// FAMA-83 (D1322): the rest of the ✦ state table — async row i: clearing sB (`required`) closes an
// open panel by itself (D1273 ②, as MA-32 and MA-37) and the reason names 证券 B 标准差（%）, once
// with focus in the field (click) and once with focus in the panel (Esc), and the loaded path of
// A → B → A. There is no whole-set rule.
import { cleanup, fireEvent } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  answered,
  clearStdDevB,
  expectNoReopen,
  expectReblocked,
  explain,
  focusInPanel,
  input,
  mendStdDevB,
  missingReason,
  panel,
  sentBodies,
  switchCompany,
  table,
  usable,
} from "./portfolio-risk-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

describe("FAMA-83 ✦ state table: cleared sB and the loaded path", () => {
  it("i, click: clearing sB closes the open panel, keeps focus and blocks ✦ until mended", async () => {
    await answered();
    input("stdDevB").focus();
    clearStdDevB();
    expect(table()).toEqual([]);
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(input("stdDevB"));
    expectReblocked(missingReason("stdDevB"));
    mendStdDevB();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
  });

  it("i, Esc: focus in the panel when sB is cleared returns to ✦; Esc and Enter reopen nothing", async () => {
    await answered();
    focusInPanel();
    clearStdDevB();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expect(explain().title).toBe("还缺“证券 B 标准差（%）”，填完全部输入即显示结果。");
    expectNoReopen();
    expectReblocked(missingReason("stdDevB"));
  });

  it("loaded path: after an answer, sB cleared → company B → A leaves ✦ blocked; click and Enter send nothing", async () => {
    const fetcher = await answered();
    clearStdDevB();
    switchCompany("BRANCH");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=BRANCH"));
    switchCompany("DEFAULT");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=DEFAULT"));
    expect(table()).toEqual([]);
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-expanded")).toBe("false");
    expectReblocked(missingReason("stdDevB"));
    expectNoReopen();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});
