// FAMA-94 (D1352): the ✦ state table's paths with the panel open. The whole-set rule x1 (k 5,001)
// shows only its text, closes an open panel by itself with focus back on ✦ and blocks it with
// "不在本页范围"; k back to 600 calculates again. Async row i: clearing k (`required`) closes an
// open panel by itself (D1273 ②); with the panel clicked open focus stays on the field, with focus
// in the panel (Esc) it returns to ✦, whose reason names 退货期满实际退货数量（件）. The loaded
// path keeps ✦ blocked across a company round trip.
import { fa46SalesWithRightOfReturn as sample } from "@erp/core/textbook";
import { fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { salesWithRightOfReturnZh as zh } from "../src/sales-with-right-of-return/sales-with-right-of-return-labels.ts";
import {
  answered,
  claims,
  clearReturned,
  expectNoReopen,
  expectReblocked,
  explain,
  focusInPanel,
  input,
  mendReturned,
  missingReason,
  overReturned,
  panel,
  resetPage,
  roundTrip,
  rules,
  sentBodies,
  stale,
  tables,
  tablesOf,
  usable,
} from "./sales-with-right-of-return-support.tsx";

afterEach(resetPage);

const returnedReason = "还缺“退货期满实际退货数量（件）”，填完全部输入即显示结果。";

describe("FAMA-94 ✦ state table: the whole-set rule with the panel open", () => {
  it("x1: only the rule text, the panel closes, focus on ✦, blocked out of scope", async () => {
    await answered();
    focusInPanel();
    overReturned();
    expect(rules()).toEqual([zh["swr.rule.returned_exceeds_sold"]]);
    expect(tables()).toEqual([]);
    expect(claims()).toEqual([]);
    expect(panel()).toBeNull();
    expect(stale()).toBe("");
    expect(document.activeElement).toBe(explain());
    expect(explain().title).toBe(zh["swr.outOfScope"]);
    expectNoReopen();
    expectReblocked(zh["swr.outOfScope"]);
  });

  it("x1 → k 600: the rule mended recovers: result shown, ✦ usable", async () => {
    const fetcher = await answered();
    overReturned();
    mendReturned();
    expect(rules()).toEqual([]);
    expect(tables()).toEqual(tablesOf(sample));
    expect(explain().title).toBe("");
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});

describe("FAMA-94 ✦ state table: cleared k and the loaded path", () => {
  it("i, click: clearing k closes the open panel, keeps focus and blocks ✦ until mended", async () => {
    await answered();
    expect(panel()).toBeTruthy();
    input("unitsReturned").focus();
    clearReturned();
    expect(tables()).toEqual([]);
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(input("unitsReturned"));
    expectReblocked(missingReason("unitsReturned"));
    expect(explain().title).toBe(returnedReason);
    mendReturned();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
  });

  it("i, Esc: focus in the panel when k is cleared returns to ✦; Esc and Enter reopen nothing", async () => {
    await answered();
    focusInPanel();
    clearReturned();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expect(explain().title).toBe(returnedReason);
    expectNoReopen();
    expectReblocked(missingReason("unitsReturned"));
  });

  it("loaded path: after an answer, k cleared → company BRANCH → DEFAULT leaves ✦ blocked; click and Enter send nothing", async () => {
    const fetcher = await answered();
    clearReturned();
    await roundTrip();
    await screen.findByRole("heading", { name: zh["swr.title"], level: 2 });
    expect(tables()).toEqual([]);
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-expanded")).toBe("false");
    expectReblocked(missingReason("unitsReturned"));
    expectNoReopen();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});
