// FAMA-92 (D1347): the ✦ state table's paths with the panel open. The whole-set rule x1 (E 10,001)
// shows only its text, closes an open panel by itself with focus back on ✦ and blocks it with
// "不在本页范围"; E back to 9,500 calculates again. Async row i: clearing Q (`required`) closes an
// open panel by itself (D1273 ②); with the panel clicked open focus stays on the field, with focus
// in the panel (Esc) it returns to ✦, whose reason names 以前期间已确认的积分收入. The loaded path
// keeps ✦ blocked across a company round trip.
import { fa45CustomerLoyaltyPoints as sample } from "@erp/core/textbook";
import { fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { customerLoyaltyPointsZh as zh } from "../src/customer-loyalty-points/customer-loyalty-points-labels.ts";
import {
  answered,
  claims,
  clearPrior,
  expectNoReopen,
  expectReblocked,
  explain,
  focusInPanel,
  input,
  mendExpected,
  mendPrior,
  missingReason,
  overExpected,
  panel,
  resetPage,
  roundTrip,
  rules,
  sentBodies,
  stale,
  tables,
  tablesOf,
  usable,
} from "./customer-loyalty-points-support.tsx";

afterEach(resetPage);

const priorReason = "还缺“以前期间已确认的积分收入”，填完全部输入即显示结果。";

describe("FAMA-92 ✦ state table: a whole-set rule with the panel open", () => {
  it("x1: only the rule text, the panel closes, focus on ✦, blocked out of scope", async () => {
    await answered();
    focusInPanel();
    overExpected();
    expect(rules()).toEqual([zh["clp.rule.expected_exceeds_granted"]]);
    expect(tables()).toEqual([]);
    expect(claims()).toEqual([]);
    expect(panel()).toBeNull();
    expect(stale()).toBe("");
    expect(document.activeElement).toBe(explain());
    expect(explain().title).toBe(zh["clp.outOfScope"]);
    expectNoReopen();
    expectReblocked(zh["clp.outOfScope"]);
  });

  it("x1 → E 9,500: the rule mended recovers: result shown, ✦ usable", async () => {
    const fetcher = await answered();
    overExpected();
    mendExpected();
    expect(rules()).toEqual([]);
    expect(tables()).toEqual(tablesOf(sample));
    expect(explain().title).toBe("");
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});

describe("FAMA-92 ✦ state table: cleared Q and the loaded path", () => {
  it("i, click: clearing Q closes the open panel, keeps focus and blocks ✦ until mended", async () => {
    await answered();
    expect(panel()).toBeTruthy();
    input("priorPointsRevenue").focus();
    clearPrior();
    expect(tables()).toEqual([]);
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(input("priorPointsRevenue"));
    expectReblocked(missingReason("priorPointsRevenue"));
    expect(explain().title).toBe(priorReason);
    mendPrior();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
  });

  it("i, Esc: focus in the panel when Q is cleared returns to ✦; Esc and Enter reopen nothing", async () => {
    await answered();
    focusInPanel();
    clearPrior();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expect(explain().title).toBe(priorReason);
    expectNoReopen();
    expectReblocked(missingReason("priorPointsRevenue"));
  });

  it("loaded path: after an answer, Q cleared → company BRANCH → DEFAULT leaves ✦ blocked; click and Enter send nothing", async () => {
    const fetcher = await answered();
    clearPrior();
    await roundTrip();
    await screen.findByRole("heading", { name: zh["clp.title"], level: 2 });
    expect(tables()).toEqual([]);
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-expanded")).toBe("false");
    expectReblocked(missingReason("priorPointsRevenue"));
    expectNoReopen();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});
