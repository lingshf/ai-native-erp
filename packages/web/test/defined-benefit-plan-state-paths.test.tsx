// FAMA-84 (D1326): the ✦ state table's paths with the panel open. The whole-set rule d (A1 1,200,
// the assets above the obligation) shows only its text, closes an open panel by itself with focus
// back on ✦, blocks it with "不在本页范围" (as FA-40's), and d′ (A1 1,150, fully funded)
// recovers. Async row i: clearing SC (`required`) closes an open panel by itself (D1273 ②); with
// the panel clicked open focus stays on the field, with focus in the panel it returns to ✦, whose
// reason names 当期服务成本. The loaded path keeps ✦ blocked across a company round trip.
import { fa41Contrasts } from "@erp/core/textbook";
import { fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { definedBenefitPlanZh as zh } from "../src/defined-benefit-plan/defined-benefit-plan-labels.ts";
import {
  amountsOf,
  answered,
  claims,
  clearServiceCost,
  expectNoReopen,
  expectReblocked,
  explain,
  focusInPanel,
  fundedAssets,
  input,
  mendServiceCost,
  missingReason,
  panel,
  resetPage,
  roundTrip,
  rules,
  sentBodies,
  stale,
  surplusAssets,
  tables,
  tablesOf,
  usable,
} from "./defined-benefit-plan-support.tsx";

afterEach(resetPage);

describe("FAMA-84 ✦ state table: the whole-set rule with the panel open", () => {
  it("d: only the rule text, the panel closes, focus on ✦, blocked out of scope", async () => {
    await answered();
    focusInPanel();
    surplusAssets();
    expect(rules()).toEqual([zh["dbp.rule.plan_surplus"]]);
    expect(tables()).toEqual([[], [], []]);
    expect(claims()).toEqual([]);
    expect(panel()).toBeNull();
    expect(stale()).toBe("");
    expect(document.activeElement).toBe(explain());
    expect(explain().title).toBe(zh["dbp.outOfScope"]);
    expectNoReopen();
    expectReblocked(zh["dbp.outOfScope"]);
  });

  it("d′: A1 1,150 (fully funded) recovers: result shown, ✦ usable", async () => {
    const fetcher = await answered();
    surplusAssets();
    fundedAssets();
    expect(rules()).toEqual([]);
    expect(tables()).toEqual(tablesOf(amountsOf(fa41Contrasts.fullyFunded)));
    expect(explain().title).toBe("");
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});

describe("FAMA-84 ✦ state table: cleared SC and the loaded path", () => {
  it("i, click: clearing SC closes the open panel, keeps focus and blocks ✦ until mended", async () => {
    await answered();
    input("currentServiceCost").focus();
    clearServiceCost();
    expect(tables()).toEqual([[], [], []]);
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(input("currentServiceCost"));
    expectReblocked(missingReason("currentServiceCost"));
    mendServiceCost();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
  });

  it("i, Esc: focus in the panel when SC is cleared returns to ✦; Esc and Enter reopen nothing", async () => {
    await answered();
    focusInPanel();
    clearServiceCost();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expect(explain().title).toBe("还缺“当期服务成本”，填完全部输入即显示结果。");
    expectNoReopen();
    expectReblocked(missingReason("currentServiceCost"));
  });

  it("loaded path: after an answer, SC cleared → company B → A leaves ✦ blocked; click and Enter send nothing", async () => {
    const fetcher = await answered();
    clearServiceCost();
    await roundTrip();
    await screen.findByRole("heading", { name: zh["dbp.title"], level: 2 });
    expect(tables()).toEqual([[], [], []]);
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-expanded")).toBe("false");
    expectReblocked(missingReason("currentServiceCost"));
    expectNoReopen();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});
