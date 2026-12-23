// FAMA-86 (D1331): the ✦ state table's paths with the panel open. The whole-set rule r1 (pd 40.01,
// 19.99% retained) shows only its text, closes an open panel by itself with focus back on ✦,
// blocks it with "不在本页范围" (as FA-41's), and r1′ (pd 40, exactly 20.00% retained) recovers.
// Async row i: clearing r (`required`) closes an open panel by itself (D1273 ②); with the panel
// clicked open focus stays on the field, with focus in the panel it returns to ✦, whose reason
// names 盈余公积提取比例（%）. The loaded path keeps ✦ blocked across a company round trip.
import { fa42Contrasts } from "@erp/core/textbook";
import { fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { equityMethodTransitionZh as zh } from "../src/equity-method-transition/equity-method-transition-labels.ts";
import {
  amountsOf,
  answered,
  belowInfluence,
  claims,
  clearReserveRate,
  expectNoReopen,
  expectReblocked,
  explain,
  focusInPanel,
  influenceEdge,
  input,
  mendReserveRate,
  missingReason,
  noTables,
  panel,
  resetPage,
  roundTrip,
  rules,
  sentBodies,
  stale,
  tables,
  tablesOf,
  usable,
} from "./equity-method-transition-support.tsx";

afterEach(resetPage);

describe("FAMA-86 ✦ state table: the whole-set rule with the panel open", () => {
  it("r1: only the rule text, the panel closes, focus on ✦, blocked out of scope", async () => {
    await answered();
    focusInPanel();
    belowInfluence();
    expect(rules()).toEqual([zh["emt.rule.remaining_below_influence"]]);
    expect(tables()).toEqual(noTables);
    expect(claims()).toEqual([]);
    expect(panel()).toBeNull();
    expect(stale()).toBe("");
    expect(document.activeElement).toBe(explain());
    expect(explain().title).toBe(zh["emt.outOfScope"]);
    expectNoReopen();
    expectReblocked(zh["emt.outOfScope"]);
  });

  it("r1′: pd 40 (exactly 20.00% retained) recovers: result shown, ✦ usable", async () => {
    const fetcher = await answered();
    belowInfluence();
    influenceEdge();
    expect(rules()).toEqual([]);
    expect(tables()).toEqual(tablesOf(amountsOf(fa42Contrasts.influenceEdge)));
    expect(explain().title).toBe("");
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});

describe("FAMA-86 ✦ state table: cleared r and the loaded path", () => {
  it("i, click: clearing r closes the open panel, keeps focus and blocks ✦ until mended", async () => {
    await answered();
    expect(panel()).toBeTruthy();
    input("reserveRate").focus();
    clearReserveRate();
    expect(tables()).toEqual(noTables);
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(input("reserveRate"));
    expectReblocked(missingReason("reserveRate"));
    expect(explain().title).toBe("还缺“盈余公积提取比例（%）”，填完全部输入即显示结果。");
    mendReserveRate();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
  });

  it("i, Esc: focus in the panel when r is cleared returns to ✦; Esc and Enter reopen nothing", async () => {
    await answered();
    focusInPanel();
    clearReserveRate();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expect(explain().title).toBe("还缺“盈余公积提取比例（%）”，填完全部输入即显示结果。");
    expectNoReopen();
    expectReblocked(missingReason("reserveRate"));
  });

  it("loaded path: after an answer, r cleared → company B → A leaves ✦ blocked; click and Enter send nothing", async () => {
    const fetcher = await answered();
    clearReserveRate();
    await roundTrip();
    await screen.findByRole("heading", { name: zh["emt.title"], level: 2 });
    expect(tables()).toEqual(noTables);
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-expanded")).toBe("false");
    expectReblocked(missingReason("reserveRate"));
    expectNoReopen();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});
