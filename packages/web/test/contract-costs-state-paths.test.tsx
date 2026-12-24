// FAMA-96 (D1361): the ✦ state table's paths with the panel open. The whole-set rule x1 (m 61)
// shows only its text, closes an open panel by itself with focus back on ✦ and blocks it with
// "不在本页范围"; m back to 12 calculates again. Async row i: clearing E (`required`) closes an
// open panel by itself (D1273 ②); with the panel clicked open focus stays on the field, with focus
// in the panel (Esc) it returns to ✦, whose reason names 估计将要发生的成本. The loaded path keeps
// ✦ blocked across a company round trip.
import { fa47ContractCosts as sample } from "@erp/core/textbook";
import { fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { contractCostsZh as zh } from "../src/contract-costs/contract-costs-labels.ts";
import {
  answered,
  claims,
  clearCostsToCome,
  expectNoReopen,
  expectReblocked,
  explain,
  focusInPanel,
  input,
  mendElapsed,
  missingReason,
  overElapsed,
  panel,
  resetPage,
  roundTrip,
  rules,
  sentBodies,
  stale,
  tables,
  tablesOf,
  type,
  usable,
} from "./contract-costs-support.tsx";

afterEach(resetPage);

const costsToComeReason = "还缺“估计将要发生的成本”，填完全部输入即显示结果。";

describe("FAMA-96 ✦ state table: the whole-set rule with the panel open", () => {
  it("x1: only the rule text, the panel closes, focus on ✦, blocked out of scope", async () => {
    await answered();
    focusInPanel();
    overElapsed();
    expect(rules()).toEqual([zh["ccs.rule.elapsed_exceeds_period"]]);
    expect(tables()).toEqual([]);
    expect(claims()).toEqual([]);
    expect(panel()).toBeNull();
    expect(stale()).toBe("");
    expect(document.activeElement).toBe(explain());
    expect(explain().title).toBe(zh["ccs.outOfScope"]);
    expect(explain().title).toBe("不在本页范围，先修改输入");
    expectNoReopen();
    expectReblocked(zh["ccs.outOfScope"]);
  });

  it("x1 → m 12: the rule mended recovers: result shown, ✦ usable", async () => {
    const fetcher = await answered();
    overElapsed();
    mendElapsed();
    expect(rules()).toEqual([]);
    expect(tables()).toEqual(tablesOf(sample));
    expect(explain().title).toBe("");
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});

describe("FAMA-96 ✦ state table: cleared E and the loaded path", () => {
  it("i, click: clearing E closes the panel, keeps focus, blocks ✦ until mended", async () => {
    await answered();
    expect(panel()).toBeTruthy();
    input("costsToCome").focus();
    clearCostsToCome();
    expect(tables()).toEqual([]);
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(input("costsToCome"));
    expectReblocked(missingReason("costsToCome"));
    expect(explain().title).toBe(costsToComeReason);
    type(input("costsToCome"), "700000");
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
  });

  it("i, Esc: focus in the panel returns to ✦ when E is cleared; nothing reopens", async () => {
    await answered();
    focusInPanel();
    clearCostsToCome();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expect(explain().title).toBe(costsToComeReason);
    expectNoReopen();
    expectReblocked(missingReason("costsToCome"));
  });

  it("loaded path: E cleared → BRANCH → DEFAULT leaves ✦ blocked; nothing sent", async () => {
    const fetcher = await answered();
    clearCostsToCome();
    await roundTrip();
    await screen.findByRole("heading", { name: zh["ccs.title"], level: 2 });
    expect(tables()).toEqual([]);
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-expanded")).toBe("false");
    expectReblocked(missingReason("costsToCome"));
    expectNoReopen();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});
