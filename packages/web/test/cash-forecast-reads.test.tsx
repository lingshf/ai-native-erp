// FG27-A (D1185): the cash forecast's own rows g′ (a new read in flight) and h′ (reads completing in
// reverse order), and S59 row h (✦ while the panel module first loads); f9 (D1273 ⑨): an open
// panel outlives a read in flight or failed. Reads and the panel module are held back and released
// by the test.
import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cashForecastZh as zh } from "../src/cash-forecast/cash-forecast-labels.ts";
import {
  answer,
  balances,
  collapse,
  explain,
  forecastFor,
  open,
  panel,
  type Reply,
  readNotice,
  sentBodies,
  settle,
  shown,
  snapshotA,
  switchCompany,
  usable,
  weeksTable,
} from "./cash-forecast-support.tsx";
import { response } from "./trade-orders-fixtures.ts";
import {
  breakWeeks,
  demo,
  expectReblocked,
  gapBalance,
  openAndSend,
  ready,
  toSeven,
} from "./cash-forecast-steps.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.doUnmock("../src/ai-interpret/interpret-panel.tsx");
  window.localStorage.clear();
});

describe("FG27-A reads in flight (g′, h′)", () => {
  it("g′: a new read for AR delay 7 blocks ✦ and hides the old table until it lands", async () => {
    const { fetcher, books } = await ready();
    books.holding = true;
    toSeven();
    expect(weeksTable()).toBeNull();
    expect(readNotice()).toBe(zh["cf.calculating"]);
    expectReblocked(zh["cf.calculating"]);
    expect(sentBodies(fetcher)).toHaveLength(0);
    await settle(() => books.held[0]?.release());
    expect(balances()[0]).toBe(gapBalance);
    expect(usable()).toBe(true);
  });

  it("h′: the 0-day read landing after the 7-day one is dropped; ✦ sends the 7-day forecast", async () => {
    const { fetcher, books } = await open([], undefined, undefined, true);
    toSeven();
    await vi.waitFor(() => expect(books.held).toHaveLength(2));
    const [zero, seven] = books.held;
    await settle(() => seven?.release());
    await settle(() => zero?.release());
    expect(balances()[0]).toBe(gapBalance);
    await openAndSend(fetcher);
    const committed = forecastFor(seven?.query ?? new URLSearchParams(), snapshotA);
    const { weeks, arDelay, apDelay, overdue } = committed.assumptions;
    expect(sentBodies(fetcher)[0]).toMatchObject({
      company: committed.company,
      month: committed.month,
      scope: { kind: "cashForecast", weeks, arDelay, apDelay, overdue, snapshot: snapshotA },
    });
    expect(await screen.findByText("演示解读")).toBeTruthy();
  });
});

describe("FG27-A an open panel outlives reads (f9, D1273 ⑨)", () => {
  /** Use case 1 answered in an open panel, then AR delay 7 read with books held. */
  async function answeredThenHeldRead() {
    const opened = await ready([demo]);
    await openAndSend(opened.fetcher);
    await screen.findByText("演示解读");
    opened.books.holding = true;
    toSeven();
    expect(readNotice()).toBe(zh["cf.calculating"]);
    return opened;
  }
  const expectPanelKept = () => {
    expect(panel()).toBeTruthy();
    expect(usable()).toBe(true);
    expect(answer("演示解读")).toBeTruthy();
  };
  const readFailure = () => document.querySelector(".cf-results [role='alert']");

  it("①: a read in flight leaves the panel open with ✦ usable, and after it lands", async () => {
    const { books } = await answeredThenHeldRead();
    expectPanelKept();
    await settle(() => books.held[0]?.release());
    expect(balances()[0]).toBe(gapBalance);
    expectPanelKept();
  });

  it("②: a failed read keeps the panel and ✦ usable; collapsed, ✦ says cf.noResult", async () => {
    const { books, fetcher } = await answeredThenHeldRead();
    await settle(() => books.held[0]?.release(response({}, 500)));
    await vi.waitFor(() => expect(readFailure()).toBeTruthy());
    expect(readNotice()).toBe("");
    expect(weeksTable()).toBeNull();
    expectPanelKept();
    collapse();
    expectReblocked(zh["cf.noResult"]);
    expect(sentBodies(fetcher)).toHaveLength(1);
  });
});

/**
 * The page in an App whose panel module loads only when `release` is called (D971 pattern):
 * vi.doMock drops an earlier load and vi.resetModules() re-evaluates the lazy page.
 */
async function openHeldPanel(replies: Reply[] = []) {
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
  const opened = await open(replies, undefined, App);
  await shown();
  fireEvent.click(explain());
  expect(panel()).toBeNull();
  return { ...opened, release: () => act(async () => release()) };
}
const loadingDone = () => act(async () => new Promise((resolve) => setTimeout(resolve, 0)));

describe("FG27-A ✦ while the panel module first loads (row h)", () => {
  it("①a: a valid change before the module arrives closes ✦ for the read; no panel appears", async () => {
    const { fetcher, release } = await openHeldPanel();
    toSeven();
    expect(explain().getAttribute("aria-expanded")).toBe("false");
    expect(explain().title).toBe(zh["cf.calculating"]);
    await release();
    await loadingDone();
    expect(panel()).toBeNull();
    await vi.waitFor(() => expect(balances()[0]).toBe(gapBalance));
    expect(usable()).toBe(true);
    await openAndSend(fetcher);
    expect(sentBodies(fetcher)[0]?.scope).toMatchObject({ arDelay: 7 });
  });

  it("①b: weeks 14 before the module arrives closes and blocks ✦; no panel appears", async () => {
    const { fetcher, release } = await openHeldPanel();
    breakWeeks();
    expect(explain().getAttribute("aria-expanded")).toBe("false");
    expectReblocked();
    await release();
    await loadingDone();
    expect(panel()).toBeNull();
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("②: pressing ✦ again before the module arrives collapses it; no panel appears", async () => {
    const { fetcher, release } = await openHeldPanel();
    fireEvent.click(explain());
    expect(explain().getAttribute("aria-expanded")).toBe("false");
    await release();
    await loadingDone();
    expect(panel()).toBeNull();
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("③: switching company before the module arrives leaves the new company with no panel", async () => {
    const { fetcher, release } = await openHeldPanel();
    switchCompany("BRANCH");
    await vi.waitFor(() => expect(window.location.hash).toContain("company=BRANCH"));
    await release();
    await loadingDone();
    expect(panel()).toBeNull();
    expect(sentBodies(fetcher)).toHaveLength(0);
  });
});
