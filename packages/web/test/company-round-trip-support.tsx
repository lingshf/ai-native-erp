// UI-19 (D1255 ③): the A → B → A steps the round-trip matrices run on every migrated page. A page
// row says only where the page is and what to clear; the steps and checks live here, once.
import { act, fireEvent, screen } from "@testing-library/react";
import { expect, vi } from "vitest";
import type { App } from "../src/App.tsx";
import {
  type Fetcher,
  panel,
  type Reply,
  sentBodies,
  switchCompany,
} from "./support-allocation-support.tsx";

const panelModule = "../src/ai-interpret/interpret-panel.tsx";

/** One page of the matrix, its helpers taken from the page's own support file. */
export type RoundTripPage = {
  name: string;
  /** The support file's `open`, called as `open("?sample=…", [], undefined, App)`. */
  open: (query: string, replies: Reply[], t: undefined, Root: typeof App) => Promise<Fetcher>;
  /** The support file's ✦. */
  explain: () => HTMLButtonElement;
  sample: string;
  /** Words of a required field's Chinese label; the first field so labelled is cleared. */
  field: string;
  /** What ✦ says it is blocked by once that field is empty. */
  reason: string;
};

type PageSupport = Pick<RoundTripPage, "open"> & { explain: () => HTMLButtonElement };

/** A matrix row: the page's support file and what this page clears. */
export const onPage = (
  support: PageSupport,
  row: Omit<RoundTripPage, "open" | "explain">,
): RoundTripPage => ({ ...row, open: support.open, explain: () => support.explain() });

/** Holds the panel's module back until the returned `release` is called (D971 pattern). */
async function holdPanelModule() {
  let release = () => {};
  const loaded = new Promise<void>((resolve) => {
    release = resolve;
  });
  vi.resetModules();
  vi.doMock(panelModule, async (load) => {
    await loaded;
    return load();
  });
  const { App } = await import("../src/App.tsx");
  return { App, release: () => act(async () => release()) };
}

export const releasePanelModule = () => vi.doUnmock(panelModule);

async function switchTo(code: string) {
  switchCompany(code);
  await vi.waitFor(() => expect(window.location.hash).toContain(`company=${code}`));
}

const clear = (label: string) =>
  fireEvent.change(screen.getAllByLabelText(label, { exact: false })[0] as HTMLInputElement, {
    target: { value: "" },
  });

const settled = () => act(async () => new Promise((resolve) => setTimeout(resolve, 0)));

/**
 * On A, ✦ is pressed while the panel's module loads and a required field is cleared; then
 * A → B → A, and the module arrives. ✦ must be blocked again, open nothing and send nothing.
 */
export async function roundTrip(page: RoundTripPage) {
  const { App, release } = await holdPanelModule();
  const fetcher = await page.open(`?sample=${page.sample}`, [], undefined, App);
  fireEvent.click(page.explain());
  clear(page.field);
  await switchTo("BRANCH");
  await switchTo("DEFAULT");
  await release();
  await settled();
  expectReblocked(page);
  expect(sentBodies(fetcher)).toHaveLength(0);
}

function expectReblocked({ explain, reason }: RoundTripPage) {
  expect(explain().getAttribute("aria-expanded")).toBe("false");
  expect(explain().getAttribute("aria-disabled")).toBe("true");
  expect(explain().title).toBe(reason);
  fireEvent.click(explain());
  expect(panel()).toBeNull();
}
