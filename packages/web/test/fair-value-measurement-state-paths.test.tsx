// FAMA-82 (D1321): the ✦ state table's paths with the panel open. The whole-set rule d (TA 2,
// the nets tie with no principal market) shows only its text, closes an open panel by itself with
// focus back on ✦, blocks it with "不在本页范围" (as MA-37's), and d′ (market A as the principal
// market, same amounts) recovers. Async row i: clearing PB (`required`) closes an open panel by
// itself (D1273 ②); with the panel clicked open focus stays on the field, with focus in the panel
// it returns to ✦, whose reason names 市场 B 的价格. The loaded path keeps ✦ blocked across a
// company round trip.
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fairValueMeasurementZh as zh } from "../src/fair-value-measurement/fair-value-measurement-labels.ts";
import {
  answered,
  choosePrincipalA,
  claims,
  clearPriceB,
  comparison,
  expectNoReopen,
  expectReblocked,
  explain,
  focusInPanel,
  input,
  measurement,
  mendPriceB,
  missingReason,
  panel,
  principalMeasurement,
  roundTrip,
  rules,
  sentBodies,
  stale,
  tieMarkets,
  usable,
} from "./fair-value-measurement-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const marketsTied = "没有主要市场时两个市场的净额相同，无法选出最有利市场，先修改输入";

describe("FAMA-82 ✦ state table: the whole-set rule with the panel open", () => {
  it("d: only the rule text, the panel closes, focus on ✦, blocked out of scope", async () => {
    await answered();
    focusInPanel();
    tieMarkets();
    expect(rules()).toEqual([marketsTied]);
    expect(comparison()).toEqual([]);
    expect(measurement()).toEqual([]);
    expect(claims()).toEqual([]);
    expect(panel()).toBeNull();
    expect(stale()).toBe("");
    expect(document.activeElement).toBe(explain());
    expect(explain().title).toBe(zh["fvm.outOfScope"]);
    expectNoReopen();
    expectReblocked(zh["fvm.outOfScope"]);
  });

  it("d′: market A as the principal market with the same tie recovers: result shown, ✦ usable", async () => {
    const fetcher = await answered();
    tieMarkets();
    choosePrincipalA();
    expect(rules()).toEqual([]);
    expect(measurement()).toEqual(principalMeasurement);
    expect(explain().title).toBe("");
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});

describe("FAMA-82 ✦ state table: cleared PB and the loaded path", () => {
  it("i, click: clearing PB closes the open panel, keeps focus and blocks ✦ until mended", async () => {
    await answered();
    input("priceB").focus();
    clearPriceB();
    expect(comparison()).toEqual([]);
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(input("priceB"));
    expectReblocked(missingReason("priceB"));
    mendPriceB();
    expect(usable()).toBe(true);
    fireEvent.click(explain());
    expect(panel()).toBeTruthy();
  });

  it("i, Esc: focus in the panel when PB is cleared returns to ✦; Esc and Enter reopen nothing", async () => {
    await answered();
    focusInPanel();
    clearPriceB();
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain());
    expect(explain().title).toBe("还缺“市场 B 的价格”，填完全部输入即显示结果。");
    expectNoReopen();
    expectReblocked(missingReason("priceB"));
  });

  it("loaded path: after an answer, PB cleared → company B → A leaves ✦ blocked; click and Enter send nothing", async () => {
    const fetcher = await answered();
    clearPriceB();
    await roundTrip();
    await screen.findByRole("heading", { name: zh["fvm.title"], level: 2 });
    expect(comparison()).toEqual([]);
    expect(panel()).toBeNull();
    expect(explain().getAttribute("aria-expanded")).toBe("false");
    expectReblocked(missingReason("priceB"));
    expectNoReopen();
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});
