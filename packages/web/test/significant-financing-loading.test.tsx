// FAMA-98 (D1364): async row h (S58 rule 13). ✦ is pressed for the first time while the panel's
// module is still loading; the test holds that module back, acts, then releases it. The last case
// is the task's own lazy-loading round trip (with the shared useResetOnCompanyChange): ✦ stays
// expanded, K is cleared and the company goes DEFAULT → BRANCH → DEFAULT before the module
// arrives — ✦ is blocked again, names 合同对价 and sends nothing.
import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import {
  choose,
  clearConsideration,
  commaConsideration,
  explain,
  fixReason,
  halfYear,
  input,
  missingReason,
  noFinancing,
  open,
  panel,
  press,
  type Reply,
  resetPage,
  roundTrip,
  send,
  sentBodies,
  switchCompany,
  tables,
} from "./significant-financing-support.tsx";

afterEach(() => {
  resetPage();
  vi.doUnmock("../src/ai-interpret/interpret-panel.tsx");
});

/**
 * FA-48 in an App whose panel module loads only when `release` is called. vi.doMock drops any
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
  const fetcher = await open("?sample=FA-48", replies, undefined, App);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
  return { fetcher, release: () => act(async () => release()) };
}

const blankPanel = async () =>
  screen.findByRole("complementary", { name: interpretLabels.zh.title });
const loadingDone = () => act(async () => new Promise((resolve) => setTimeout(resolve, 0)));
const expanded = () => explain().getAttribute("aria-expanded");

/** ✦ is blocked for the missing K, collapsed, and neither a click nor Enter opens it. */
function expectStillBlocked() {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(missingReason("consideration"));
  expect(explain().title).toBe("还缺“合同对价”，填完全部输入即显示结果。");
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

/** A valid `change` while the module loads: the panel comes blank, then sends `input`. */
async function expectSentAfterLoading(change: () => void, sent: Record<string, string>) {
  const { fetcher, release } = await openHeld();
  change();
  await release();
  await blankPanel();
  expect(screen.queryByText("演示解读")).toBeNull();
  expect(sentBodies(fetcher)).toHaveLength(0);
  await send(fetcher);
  expect(sentBodies(fetcher)[0]?.scope).toMatchObject({
    kind: "significantFinancing",
    input: sent,
  });
}

describe("FAMA-98 ✦ while the panel module first loads (row h)", () => {
  it("①a: a valid change (n 1): the panel comes blank, then sends the new input", async () => {
    await expectSentAfterLoading(noFinancing, { years: "1" });
  });

  it("①a′: the timing switched to advance: the panel sends the new choice", async () => {
    await expectSentAfterLoading(() => choose("advance"), { timing: "advance" });
  });

  it('①b: K "1,210,000": it closes and blocks ✦; no panel appears (D1273 ②)', async () => {
    await expectClosedWhileLoading(commaConsideration);
    expect(explain().title).toBe(fixReason("consideration"));
  });

  it("①b′: n 2.5: it closes and names 间隔年数", async () => {
    await expectClosedWhileLoading(halfYear);
    expect(explain().title).toBe("先修正“间隔年数”。");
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

  it("round trip: expanded, K cleared, DEFAULT → BRANCH → DEFAULT: ✦ stays blocked", async () => {
    const { fetcher, release } = await openHeld();
    // Not collapsed first: the cleared field itself must close the panel (D1273 ②).
    expect(expanded()).toBe("true");
    clearConsideration();
    expect(tables()).toEqual([]);
    await roundTrip();
    expect(input("consideration").value).toBe("");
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
