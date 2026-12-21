// FAMA-75 (D1309): async row h (S58 rule 13). ✦ is pressed for the first time while the panel's
// module is still loading; the test holds that module back, acts, then releases it. The last case
// is the task's own lazy-loading round trip (D1253 ①, with the shared useResetOnCompanyChange): ✦
// stays expanded, U is cleared and the company goes A → B → A before the module arrives — ✦ is
// blocked again, names 未担保余值 and sends nothing.
import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import {
  classification,
  clearResidual,
  explain,
  fractionalRate,
  input,
  longLife,
  missingReason,
  open,
  panel,
  press,
  type Reply,
  send,
  sentBodies,
  switchCompany,
} from "./lessor-lease-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.doUnmock("../src/ai-interpret/interpret-panel.tsx");
  window.localStorage.clear();
});

/**
 * FA-38 in an App whose panel module loads only when `release` is called. vi.doMock drops any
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
  const fetcher = await open("?sample=FA-38", replies, undefined, App);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
  return { fetcher, release: () => act(async () => release()) };
}

const blankPanel = async () =>
  screen.findByRole("complementary", { name: interpretLabels.zh.title });
const loadingDone = () => act(async () => new Promise((resolve) => setTimeout(resolve, 0)));
const expanded = () => explain().getAttribute("aria-expanded");

/** ✦ is blocked for the missing 未担保余值, collapsed, and neither a click nor Enter opens it. */
function expectStillBlocked() {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(missingReason("unguaranteedResidual"));
  expect(explain().title).toBe("还缺“未担保余值”，填完全部输入即显示结果。");
  expect(expanded()).toBe("false");
  fireEvent.click(explain());
  expect(panel()).toBeNull();
  explain().focus();
  press("Enter");
  expect(panel()).toBeNull();
}

/** Switches to company B and back to A, waiting for the address each time. */
async function roundTrip() {
  switchCompany("BRANCH");
  await vi.waitFor(() => expect(window.location.hash).toContain("company=BRANCH"));
  switchCompany("DEFAULT");
  await vi.waitFor(() => expect(window.location.hash).toContain("company=DEFAULT"));
}

describe("FAMA-75 ✦ while the panel module first loads (row h)", () => {
  it("①a: a valid change: the panel comes blank, sends nothing, and sends the new input", async () => {
    const { fetcher, release } = await openHeld();
    longLife();
    await release();
    await blankPanel();
    expect(screen.queryByText("演示解读")).toBeNull();
    expect(sentBodies(fetcher)).toHaveLength(0);
    await send(fetcher);
    expect(sentBodies(fetcher)[0]?.scope).toMatchObject({ input: { usefulLife: "7" } });
  });

  it("①b: r 6.001: it closes and blocks ✦; no panel appears (D1273 ②)", async () => {
    const { fetcher, release } = await openHeld();
    fractionalRate();
    expect(expanded()).toBe("false");
    expect(explain().getAttribute("aria-disabled")).toBe("true");
    await release();
    await loadingDone();
    expect(panel()).toBeNull();
    expect(sentBodies(fetcher)).toHaveLength(0);
    expect(classification()).toEqual([]);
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

  it("round trip: still expanded, U cleared, A → B → A before the module arrives: ✦ stays blocked", async () => {
    const { fetcher, release } = await openHeld();
    // Not collapsed first: the cleared field itself must close the panel (D1273 ②).
    expect(expanded()).toBe("true");
    clearResidual();
    expect(classification()).toEqual([]);
    await roundTrip();
    expect(input("unguaranteedResidual").value).toBe("");
    expect(classification()).toEqual([]);
    expectStillBlocked();
    await release();
    await loadingDone();
    expectStillBlocked();
    await loadingDone();
    expect(panel()).toBeNull();
    expect(sentBodies(fetcher)).toHaveLength(0);
  });
});
