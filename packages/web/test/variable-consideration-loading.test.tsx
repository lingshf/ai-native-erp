// FAMA-90 (D1340): async row h (S58 rule 13). ✦ is pressed for the first time while the panel's
// module is still loading; the test holds that module back, acts, then releases it. The last case
// is the task's own lazy-loading round trip (with the shared useResetOnCompanyChange): ✦ stays
// expanded, C is cleared and the company goes DEFAULT → BRANCH → DEFAULT before the module
// arrives — ✦ is blocked again, names 限制上限（极可能不会发生重大转回的金额） and sends nothing.
import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { variableConsiderationZh as zh } from "../src/variable-consideration/variable-consideration-labels.ts";
import {
  brokenSum,
  clearConstraint,
  commaConstraint,
  explain,
  fixReason,
  input,
  looseConstraint,
  missingReason,
  mostLikelyMethod,
  negativeProbability,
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
} from "./variable-consideration-support.tsx";

afterEach(() => {
  resetPage();
  vi.doUnmock("../src/ai-interpret/interpret-panel.tsx");
});

/**
 * FA-44 in an App whose panel module loads only when `release` is called. vi.doMock drops any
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
  const fetcher = await open("?sample=FA-44", replies, undefined, App);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
  return { fetcher, release: () => act(async () => release()) };
}

const blankPanel = async () =>
  screen.findByRole("complementary", { name: interpretLabels.zh.title });
const loadingDone = () => act(async () => new Promise((resolve) => setTimeout(resolve, 0)));
const expanded = () => explain().getAttribute("aria-expanded");

/** ✦ is blocked for the missing C, collapsed, and neither a click nor Enter opens it. */
function expectStillBlocked() {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(missingReason("constraintAmount"));
  expect(explain().title).toBe(
    "还缺“限制上限（极可能不会发生重大转回的金额）”，填完全部输入即显示结果。",
  );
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
  expect(tables()).toEqual([]);
}

describe("FAMA-90 ✦ while the panel module first loads (row h)", () => {
  it("①a: a valid change: the panel comes blank, sends nothing, and sends the new input", async () => {
    const { fetcher, release } = await openHeld();
    looseConstraint();
    await release();
    await blankPanel();
    expect(screen.queryByText("演示解读")).toBeNull();
    expect(sentBodies(fetcher)).toHaveLength(0);
    await send(fetcher);
    expect(sentBodies(fetcher)[0]?.scope).toMatchObject({
      kind: "variableConsideration",
      input: { constraintAmount: "150000" },
    });
  });

  it("①a′: the method to mostLikely is a valid change: the new method is sent", async () => {
    const { fetcher, release } = await openHeld();
    mostLikelyMethod();
    await release();
    await blankPanel();
    await send(fetcher);
    expect(sentBodies(fetcher)[0]?.scope).toMatchObject({
      kind: "variableConsideration",
      input: { method: "mostLikely" },
    });
  });

  it("①b: C 100,000: it closes and blocks ✦; no panel appears (D1273 ②)", async () => {
    await expectClosedWhileLoading(commaConstraint);
    expect(explain().title).toBe(fixReason("constraintAmount"));
  });

  it("①b′: p₂ -30: it closes and names 可能结果 2 的概率（%）", async () => {
    await expectClosedWhileLoading(negativeProbability);
    expect(explain().title).toBe("先修正“可能结果 2 的概率（%）”。");
  });

  it("①c: p₃ 49.99 (x1): it closes, shows only the rule and blocks ✦ as out of scope", async () => {
    await expectClosedWhileLoading(brokenSum);
    expect(rules()).toEqual([zh["vc.rule.probability_sum"]]);
    expect(explain().title).toBe(zh["vc.outOfScope"]);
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

  it("round trip: still expanded, C cleared, DEFAULT → BRANCH → DEFAULT before the module arrives: ✦ stays blocked", async () => {
    const { fetcher, release } = await openHeld();
    // Not collapsed first: the cleared field itself must close the panel (D1273 ②).
    expect(expanded()).toBe("true");
    clearConstraint();
    expect(tables()).toEqual([]);
    await roundTrip();
    expect(input("constraintAmount").value).toBe("");
    expect(tables()).toEqual([]);
    expectStillBlocked();
    await release();
    await loadingDone();
    expectStillBlocked();
    await loadingDone();
    expect(panel()).toBeNull();
    expect(sentBodies(fetcher)).toHaveLength(0);
  });
});
