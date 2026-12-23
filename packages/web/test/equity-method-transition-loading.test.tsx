// FAMA-86 (D1331): async row h (S58 rule 13). ✦ is pressed for the first time while the panel's
// module is still loading; the test holds that module back, acts, then releases it. The last case
// is the task's own lazy-loading round trip (D1253 ①, with the shared useResetOnCompanyChange): ✦
// stays expanded, r is cleared and the company goes A → B → A before the module arrives — ✦ is
// blocked again, names 盈余公积提取比例（%） and sends nothing.
import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { equityMethodTransitionZh as zh } from "../src/equity-method-transition/equity-method-transition-labels.ts";
import {
  bargainFairValue,
  belowInfluence,
  clearReserveRate,
  explain,
  fixReason,
  fractionalProceeds,
  input,
  missingReason,
  noTables,
  open,
  panel,
  press,
  type Reply,
  resetPage,
  roundTrip,
  rules,
  send,
  sentBodies,
  switchCompany,
  tables,
} from "./equity-method-transition-support.tsx";

afterEach(() => {
  resetPage();
  vi.doUnmock("../src/ai-interpret/interpret-panel.tsx");
});

/**
 * FA-42 in an App whose panel module loads only when `release` is called. vi.doMock drops any
 * earlier load of the module and vi.resetModules() re-evaluates the page, whose lazy() would
 * otherwise keep the module it once loaded, so every test here sees a first load (D971 pattern).
 */
async function openHeld(replies: Reply[] = []) {
  let release = () => {};
  const loaded = new Promise<void>((resolve) => {
    release = resolve;
  });
  vi.resetModules();
  vi.doMock("../src/ai-interpret/interpret-panel.tsx", async (load) => {
    await loaded;
    return load();
  });
  const { App } = await import("../src/App.tsx");
  const fetcher = await open("?sample=FA-42", replies, undefined, App);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
  return { fetcher, release: () => act(async () => release()) };
}

const blankPanel = async () =>
  screen.findByRole("complementary", { name: interpretLabels.zh.title });
const loadingDone = () => act(async () => new Promise((resolve) => setTimeout(resolve, 0)));
const expanded = () => explain().getAttribute("aria-expanded");

/** ✦ is blocked for the missing r, collapsed, and neither a click nor Enter opens it. */
function expectStillBlocked() {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(missingReason("reserveRate"));
  expect(explain().title).toBe("还缺“盈余公积提取比例（%）”，填完全部输入即显示结果。");
  expect(expanded()).toBe("false");
  fireEvent.click(explain());
  expect(panel()).toBeNull();
  explain().focus();
  press("Enter");
  expect(panel()).toBeNull();
}

/** `change` made while the module loads closes ✦; after it arrives no panel appears or sends. */
async function expectClosedWhileLoading(change: () => void) {
  const { fetcher, release } = await openHeld();
  change();
  expect(expanded()).toBe("false");
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  await release();
  await loadingDone();
  expect(panel()).toBeNull();
  expect(sentBodies(fetcher)).toHaveLength(0);
  expect(tables()).toEqual(noTables);
}

describe("FAMA-86 ✦ while the panel module first loads (row h)", () => {
  it("①a: a valid change: the panel comes blank, sends nothing, and sends the new input", async () => {
    const { fetcher, release } = await openHeld();
    bargainFairValue();
    await release();
    await blankPanel();
    expect(screen.queryByText("演示解读")).toBeNull();
    expect(sentBodies(fetcher)).toHaveLength(0);
    await send(fetcher);
    expect(sentBodies(fetcher)[0]?.scope).toMatchObject({
      kind: "equityMethodTransition",
      input: { acquisitionFairNetAssets: "11000000" },
    });
  });

  it("①b: P 2600000.001: it closes and blocks ✦; no panel appears (D1273 ②)", async () => {
    await expectClosedWhileLoading(fractionalProceeds);
    expect(explain().title).toBe(fixReason("disposalProceeds"));
  });

  it("①c: pd 40.01 (r1): it closes, shows only the rule and blocks ✦ as out of scope", async () => {
    await expectClosedWhileLoading(belowInfluence);
    expect(rules()).toEqual([zh["emt.rule.remaining_below_influence"]]);
    expect(explain().title).toBe(zh["emt.outOfScope"]);
  });

  it("②: pressing ✦ again before the module arrives collapses it; no panel appears", async () => {
    const { fetcher, release } = await openHeld();
    fireEvent.click(explain());
    expect(expanded()).toBe("false");
    await release();
    await loadingDone();
    expect(panel()).toBeNull();
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("③: switching company before the module arrives leaves the new company with no panel", async () => {
    const { fetcher, release } = await openHeld();
    switchCompany("BRANCH");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=BRANCH"));
    await release();
    await loadingDone();
    expect(panel()).toBeNull();
    expect(expanded()).toBe("false");
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("round trip: still expanded, r cleared, A → B → A before the module arrives: ✦ stays blocked", async () => {
    const { fetcher, release } = await openHeld();
    // Not collapsed first: the cleared field itself must close the panel (D1273 ②).
    expect(expanded()).toBe("true");
    clearReserveRate();
    expect(tables()).toEqual(noTables);
    await roundTrip();
    expect(input("reserveRate").value).toBe("");
    expect(tables()).toEqual(noTables);
    expectStillBlocked();
    await release();
    await loadingDone();
    expectStillBlocked();
    await loadingDone();
    expect(panel()).toBeNull();
    expect(sentBodies(fetcher)).toHaveLength(0);
  });
});
