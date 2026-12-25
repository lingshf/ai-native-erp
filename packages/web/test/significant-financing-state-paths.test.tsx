// FAMA-98 (D1364): the ✦ state table's paths with the panel open. FA-48 has no whole-set rule, so
// an invalid n (2.5) takes its place: it closes an open panel by itself with focus back on ✦ and
// blocks it naming 间隔年数; n back to 2 calculates again. The timing switched and switched back
// is the sample again: no notice. Async row i: clearing K (`required`) closes an open panel by
// itself (D1273 ②); with the panel clicked open focus stays on the field, with focus in the panel
// (Esc) it returns to ✦, whose reason names 合同对价. The loaded path keeps ✦ blocked across a
// company round trip.
import { fa48SignificantFinancing as sample } from "@erp/core/textbook";
import { fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { significantFinancingZh as zh } from "../src/significant-financing/significant-financing-labels.ts";
import {
  answered,
  choose,
  claims,
  clearConsideration,
  expectNoReopen,
  expectReblocked,
  explain,
  fixReason,
  focusInPanel,
  halfYear,
  heads,
  input,
  missingReason,
  panel,
  radio,
  resetPage,
  roundTrip,
  scheduleHeads,
  sentBodies,
  stale,
  tables,
  tablesOf,
  type,
  usable,
} from "./significant-financing-support.tsx";

afterEach(resetPage);

const considerationReason = "还缺“合同对价”，填完全部输入即显示结果。";

describe("FAMA-98 ✦ state table: changes with the panel open", () => {
  it("n 2.5: no result, the panel closes, focus on ✦, blocked naming 间隔年数", async () => {
    await answered();
    focusInPanel();
    halfYear();
    expect(tables()).toEqual([]);
    expect(claims()).toEqual([]);
    expect(panel()).toBeNull();
    expect(stale()).toBe("");
    expect(document.activeElement).toBe(explain());
    expect(explain().title).toBe("先修正“间隔年数”。");
    expectNoReopen();
    expectReblocked(fixReason("years"));
  });

  it("n 2.5 → 2: mended recovers: result shown, ✦ usable, a new panel sends nothing", async () => {
    const fetcher = await answered();
    halfYear();
    type(input("years"), "2");
    expect(tables()).toEqual(tablesOf(sample));
    expect(explain().title).toBe("");
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });

  it("advance → deferred: stale, then the sample again with no notice", async () => {
    await answered();
    choose("advance");
    expect(stale()).toBe(zh["sfc.stale"]);
    expect(heads()[1]).toEqual(scheduleHeads("advance"));
    expect(panel()).toBeTruthy();
    choose("deferred");
    expect(radio("deferred").checked).toBe(true);
    expect(stale()).toBe("");
    expect(tables()).toEqual(tablesOf(sample));
    expect(heads()[1]).toEqual(scheduleHeads("deferred"));
    expect(screen.getByText("演示解读")).toBeTruthy();
  });
});

describe("FAMA-98 ✦ state table: cleared K and the loaded path", () => {
  it("i, click: clearing K closes the panel, keeps focus, blocks ✦ until mended", async () => {
    await answered();
    expect(panel()).toBeTruthy();
    input("consideration").focus();
    clearConsideration();
    expect(tables()).toEqual([]);
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(input("consideration"));
    expectReblocked(missingReason("consideration"));
    expect(explain().title).toBe(considerationReason);
    type(input("consideration"), "1210000");
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
  });

  it("i, Esc: focus in the panel returns to ✦ when K is cleared; nothing reopens", async () => {
    await answered();
    focusInPanel();
    clearConsideration();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expect(explain().title).toBe(considerationReason);
    expectNoReopen();
    expectReblocked(missingReason("consideration"));
  });

  it("loaded path: K cleared → BRANCH → DEFAULT leaves ✦ blocked; nothing sent", async () => {
    const fetcher = await answered();
    clearConsideration();
    await roundTrip();
    await screen.findByRole("heading", { name: zh["sfc.title"], level: 2 });
    expect(tables()).toEqual([]);
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-expanded")).toBe("false");
    expectReblocked(missingReason("consideration"));
    expectNoReopen();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});
