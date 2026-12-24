// FAMA-96 (D1361): async row h (S58 rule 13). ✦ is pressed for the first time while the panel's
// module is still loading; the test holds that module back, acts, then releases it. The last case
// is the task's own lazy-loading round trip (with the shared useResetOnCompanyChange): ✦ stays
// expanded, E is cleared and the company goes DEFAULT → BRANCH → DEFAULT before the module
// arrives — ✦ is blocked again, names 估计将要发生的成本 and sends nothing.
import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { contractCostsZh as zh } from "../src/contract-costs/contract-costs-labels.ts";
import {
  clearCostsToCome,
  commaConsideration,
  explain,
  fixReason,
  fullImpairment,
  halfMonth,
  input,
  missingReason,
  open,
  overElapsed,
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
} from "./contract-costs-support.tsx";

afterEach(() => {
  resetPage();
  vi.doUnmock("../src/ai-interpret/interpret-panel.tsx");
});

/**
 * FA-47 in an App whose panel module loads only when `release` is called. vi.doMock drops any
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
  const fetcher = await open("?sample=FA-47", replies, undefined, App);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
  return { fetcher, release: () => act(async () => release()) };
}

const blankPanel = async () =>
  screen.findByRole("complementary", { name: interpretLabels.zh.title });
const loadingDone = () => act(async () => new Promise((resolve) => setTimeout(resolve, 0)));
const expanded = () => explain().getAttribute("aria-expanded");

/** ✦ is blocked for the missing E, collapsed, and neither a click nor Enter opens it. */
function expectStillBlocked() {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(missingReason("costsToCome"));
  expect(explain().title).toBe("还缺“估计将要发生的成本”，填完全部输入即显示结果。");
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

describe("FAMA-96 ✦ while the panel module first loads (row h)", () => {
  it("①a: a valid change: the panel comes blank, then sends the new input", async () => {
    const { fetcher, release } = await openHeld();
    fullImpairment();
    await release();
    await blankPanel();
    expect(screen.queryByText("演示解读")).toBeNull();
    expect(sentBodies(fetcher)).toHaveLength(0);
    await send(fetcher);
    expect(sentBodies(fetcher)[0]?.scope).toMatchObject({
      kind: "contractCosts",
      input: { costsToCome: "1000000" },
    });
  });

  it('①b: R "1,000,000": it closes and blocks ✦; no panel appears (D1273 ②)', async () => {
    await expectClosedWhileLoading(commaConsideration);
    expect(explain().title).toBe(fixReason("remainingConsideration"));
  });

  it("①b′: T 60.5: it closes and names 摊销期（月）", async () => {
    await expectClosedWhileLoading(halfMonth);
    expect(explain().title).toBe("先修正“摊销期（月）”。");
  });

  it("①c: m 61 (x1): it closes, shows only the rule and blocks ✦ as out of scope", async () => {
    await expectClosedWhileLoading(overElapsed);
    expect(rules()).toEqual([zh["ccs.rule.elapsed_exceeds_period"]]);
    expect(explain().title).toBe(zh["ccs.outOfScope"]);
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

  it("③: switching company before the module arrives leaves no panel", async () => {
    const { fetcher, release } = await openHeld();
    switchCompany("BRANCH");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=BRANCH"));
    await release();
    await loadingDone();
    expect(panel()).toBeNull();
    expect(expanded()).toBe("false");
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("round trip: expanded, E cleared, DEFAULT → BRANCH → DEFAULT: ✦ stays blocked", async () => {
    const { fetcher, release } = await openHeld();
    // Not collapsed first: the cleared field itself must close the panel (D1273 ②).
    expect(expanded()).toBe("true");
    clearCostsToCome();
    expect(tables()).toEqual([]);
    await roundTrip();
    expect(input("costsToCome").value).toBe("");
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
