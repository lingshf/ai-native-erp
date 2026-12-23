// FAMA-88 (D1336): async row h (S58 rule 13). ✦ is pressed for the first time while the panel's
// module is still loading; the test holds that module back, acts, then releases it. The last case
// is the task's own lazy-loading round trip (D1253 ①, with the shared useResetOnCompanyChange): ✦
// stays expanded, R is cleared and the company goes A → B → A before the module arrives — ✦ is
// blocked again, names 年租金（每年年末支付） and sends nothing.
import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { saleLeasebackZh as zh } from "../src/sale-leaseback/sale-leaseback-labels.ts";
import {
  belowFairPrice,
  choose,
  clearRent,
  explain,
  fixReason,
  fractionalPrice,
  input,
  missingReason,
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
  wholeAssetRent,
} from "./sale-leaseback-support.tsx";

afterEach(() => {
  resetPage();
  vi.doUnmock("../src/ai-interpret/interpret-panel.tsx");
});

/**
 * FA-43 in an App whose panel module loads only when `release` is called. vi.doMock drops any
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
  const fetcher = await open("?sample=FA-43", replies, undefined, App);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
  return { fetcher, release: () => act(async () => release()) };
}

const blankPanel = async () =>
  screen.findByRole("complementary", { name: interpretLabels.zh.title });
const loadingDone = () => act(async () => new Promise((resolve) => setTimeout(resolve, 0)));
const expanded = () => explain().getAttribute("aria-expanded");

/** ✦ is blocked for the missing R, collapsed, and neither a click nor Enter opens it. */
function expectStillBlocked() {
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(missingReason("annualRent"));
  expect(explain().title).toBe("还缺“年租金（每年年末支付）”，填完全部输入即显示结果。");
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

describe("FAMA-88 ✦ while the panel module first loads (row h)", () => {
  it("①a: a valid change: the panel comes blank, sends nothing, and sends the new input", async () => {
    const { fetcher, release } = await openHeld();
    belowFairPrice();
    await release();
    await blankPanel();
    expect(screen.queryByText("演示解读")).toBeNull();
    expect(sentBodies(fetcher)).toHaveLength(0);
    await send(fetcher);
    expect(sentBodies(fetcher)[0]?.scope).toMatchObject({
      kind: "saleLeaseback",
      input: { price: "4600000" },
    });
  });

  it("①a′: the choice to 不属于销售 is a valid change: the new choice is sent", async () => {
    const { fetcher, release } = await openHeld();
    choose("notSale");
    await release();
    await blankPanel();
    await send(fetcher);
    expect(sentBodies(fetcher)[0]?.scope).toMatchObject({
      kind: "saleLeaseback",
      input: { transfer: "notSale" },
    });
  });

  it("①b: P 5400000.001: it closes and blocks ✦; no panel appears (D1273 ②)", async () => {
    await expectClosedWhileLoading(fractionalPrice);
    expect(explain().title).toBe(fixReason("price"));
  });

  it("①c: R 750,000 (r3): it closes, shows only the rule and blocks ✦ as out of scope", async () => {
    await expectClosedWhileLoading(wholeAssetRent);
    expect(rules()).toEqual([zh["slb.rule.leaseback_whole_asset"]]);
    expect(explain().title).toBe(zh["slb.outOfScope"]);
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

  it("round trip: still expanded, R cleared, A → B → A before the module arrives: ✦ stays blocked", async () => {
    const { fetcher, release } = await openHeld();
    // Not collapsed first: the cleared field itself must close the panel (D1273 ②).
    expect(expanded()).toBe("true");
    clearRent();
    expect(tables()).toEqual([]);
    await roundTrip();
    expect(input("annualRent").value).toBe("");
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
