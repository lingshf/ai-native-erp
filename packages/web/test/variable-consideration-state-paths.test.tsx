// FAMA-90 (D1340): the ✦ state table's paths with the panel open. The whole-set rule x1 (p₃ 49.99)
// shows only its text, closes an open panel by itself with focus back on ✦ and blocks it with
// "不在本页范围"; p₃ back to 50 calculates again. Async row i: clearing C (`required`) closes an
// open panel by itself (D1273 ②); with the panel clicked open focus stays on the field, with focus
// in the panel it returns to ✦, whose reason names 限制上限（极可能不会发生重大转回的金额）. The
// loaded path keeps ✦ blocked across a company round trip; the method's round trip is exact.
import { fa44Contrasts, fa44VariableConsideration as sample } from "@erp/core/textbook";
import { fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { variableConsiderationZh as zh } from "../src/variable-consideration/variable-consideration-labels.ts";
import {
  answered,
  brokenSum,
  chooseMethod,
  claims,
  clearConstraint,
  expectNoReopen,
  expectReblocked,
  explain,
  focusInPanel,
  input,
  mendConstraint,
  mendSum,
  missingReason,
  mostLikelyMethod,
  panel,
  resetPage,
  roundTrip,
  rules,
  sentBodies,
  stale,
  tables,
  tablesOf,
  usable,
} from "./variable-consideration-support.tsx";

afterEach(resetPage);

const limitReason = "还缺“限制上限（极可能不会发生重大转回的金额）”，填完全部输入即显示结果。";

describe("FAMA-90 ✦ state table: the whole-set rule with the panel open", () => {
  it("x1: only the rule text, the panel closes, focus on ✦, blocked out of scope", async () => {
    await answered();
    focusInPanel();
    brokenSum();
    expect(rules()).toEqual([zh["vc.rule.probability_sum"]]);
    expect(tables()).toEqual([]);
    expect(claims()).toEqual([]);
    expect(panel()).toBeNull();
    expect(stale()).toBe("");
    expect(document.activeElement).toBe(explain());
    expect(explain().title).toBe(zh["vc.outOfScope"]);
    expectNoReopen();
    expectReblocked(zh["vc.outOfScope"]);
  });

  it("x1 → p₃ 50: the sum mended recovers: result shown, ✦ usable", async () => {
    const fetcher = await answered();
    brokenSum();
    mendSum();
    expect(rules()).toEqual([]);
    expect(tables()).toEqual(tablesOf(sample));
    expect(explain().title).toBe("");
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });

  it("the method's round trip: mostLikely and back gives the sample value for value", async () => {
    await answered();
    mostLikelyMethod();
    expect(stale()).toBe(zh["vc.stale"]);
    expect(tables()).toEqual(tablesOf(fa44Contrasts.c ?? sample));
    chooseMethod("expectedValue");
    expect(stale()).toBe("");
    expect(tables()).toEqual(tablesOf(sample));
  });
});

describe("FAMA-90 ✦ state table: cleared C and the loaded path", () => {
  it("i, click: clearing C closes the open panel, keeps focus and blocks ✦ until mended", async () => {
    await answered();
    expect(panel()).toBeTruthy();
    input("constraintAmount").focus();
    clearConstraint();
    expect(tables()).toEqual([]);
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(input("constraintAmount"));
    expectReblocked(missingReason("constraintAmount"));
    expect(explain().title).toBe(limitReason);
    mendConstraint();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
  });

  it("i, Esc: focus in the panel when C is cleared returns to ✦; Esc and Enter reopen nothing", async () => {
    await answered();
    focusInPanel();
    clearConstraint();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expect(explain().title).toBe(limitReason);
    expectNoReopen();
    expectReblocked(missingReason("constraintAmount"));
  });

  it("loaded path: after an answer, C cleared → company BRANCH → DEFAULT leaves ✦ blocked; click and Enter send nothing", async () => {
    const fetcher = await answered();
    clearConstraint();
    await roundTrip();
    await screen.findByRole("heading", { name: zh["vc.title"], level: 2 });
    expect(tables()).toEqual([]);
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-expanded")).toBe("false");
    expectReblocked(missingReason("constraintAmount"));
    expectNoReopen();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});
