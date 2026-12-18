// S75 ① (D1284, Backlog 22), real Chrome: a target scrolled into view stops below the sticky app
// bar (`--appbar-h`). Page: the companies list (form on top, a several-viewport catalogue below).
// s1–s3′: the first field, tucked under the bar, comes back via focus()/Shift+Tab below it; at 761
// px (s3′) and in s4 no sticky or fixed element covers the target (D1284 ⑦). Up to 760 px the
// sticky nav strip is Backlog 23 (D1286). s4: scrollIntoView({ block: "start" }) stops at the bar;
// s5: Tab in the ✦ panel keeps its chrome; s6: a fresh load starts at 0 and does not overflow.
import { join } from "node:path";
import assert from "node:assert/strict";
import { afterAll, beforeAll, test, vi } from "vitest";
import type { Page } from "playwright";
import { MasterDataService } from "@erp/core/application";
import { cvpZh } from "../../../web/src/management/cvp-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectNoOverflow, expectPanelChrome } from "../support/ai-interpret-layout.ts";
import {
  button,
  type Phase,
  runCase,
  type Theme,
  visible,
} from "../support/business-events-gui.ts";
import { migrateFile } from "../support/textbook-http.ts";
import { demoSend, interpretPanel } from "../support/textbook-walkthrough.ts";
import { expectInViewport } from "../support/textbook-walkthrough-fa36-view.ts";
import {
  appbarHeight,
  expectRootScrolls,
  expectUnobscured,
  logNavGap,
  topOf,
  tuckUnderAppbar,
} from "../support/scroll-padding-view.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";

const phase: Phase = (name, started) => guiPhase("scroll-padding", name, started);
const log = diagnostics("scroll-padding");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
let address = "";

beforeAll(async () => {
  const started = performance.now();
  const filename = join(harness.directory, "scroll-padding.sqlite");
  await migrateFile(filename);
  const store = createMasterDataStore({ filename });
  try {
    await new MasterDataService(store).initialize(2026);
  } finally {
    await store.close();
  }
  vi.stubEnv("AI_PROVIDER", "demo");
  address = await (await serveFile(harness.webRoot, servers, filename)).listen();
  phase("database", started);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

type Case = { width: number; language: Language; theme: Theme };
const at = ({ width, language, theme }: Case) => `${width} px ${language} ${theme}`;
const options = (name: string, { language, theme }: Case) =>
  ({ launching: harness.launching, phase, log, name, language, theme }) as const;

/** The new-company form's first two fields, in Tab order (companies/company-form.tsx). */
const firstField = (page: Page) => page.locator("#company-code");
const secondField = (page: Page) => page.locator("#company-name");
/** A catalogue cell well down the page, with more than a viewport of content below it. */
const catalogueCell = (page: Page) =>
  page.locator("table.textbook-table tbody.textbook-chapter").nth(1).locator("td").first();

/** D1284: opens the companies list at `width` × 900 and waits for the form and the catalogue. */
async function openCompanies(page: Page, width: number) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(`${address}/#/companies`);
  await visible(firstField(page));
  await visible(catalogueCell(page));
}

/** s1–s3: how the first field is brought back — focus() or Shift+Tab from the second field. */
type Return = "focus" | "shift-tab";

async function bringBack(page: Page, how: Return) {
  if (how === "focus") return firstField(page).evaluate((element) => element.focus());
  await secondField(page).evaluate((element) => element.focus({ preventScroll: true }));
  await page.keyboard.press("Shift+Tab");
  const focused = await page.evaluate(() => document.activeElement?.id);
  assert.equal(focused, "company-code", "Shift+Tab reaches the first field");
}

const returns: (Case & { how: Return })[] = [
  { width: 390, language: "zh", theme: "red", how: "focus" },
  { width: 390, language: "en", theme: "green", how: "shift-tab" },
  { width: 760, language: "zh", theme: "green", how: "focus" },
  { width: 761, language: "zh", theme: "green", how: "focus" },
];
/** D1284 ⑦: from here the sidebar is a left column, so the target must be wholly unobscured. */
const UNOBSCURED_FROM = 761;

test.each(returns)(
  "s1–s3′ ($width px, $language, $theme, $how): the field scrolls back below the app bar",
  async (kase) => {
    const name = `scroll-padding-${kase.how}-${kase.width}`;
    await runCase(options(name, kase), async (page) => {
      await openCompanies(page, kase.width);
      await expectRootScrolls(page, at(kase));
      await tuckUnderAppbar(page, firstField(page), at(kase));
      await bringBack(page, kase.how);
      await logNavGap(page, "#company-code", at(kase));
      await expectInViewport(firstField(page), `${at(kase)} ${kase.how}`);
      if (kase.width >= UNOBSCURED_FROM) await expectUnobscured(firstField(page), at(kase));
    });
  },
  90_000,
);

test("s4 (1280 px, en, red): scrollIntoView({ block: 'start' }) stops at the app bar", async () => {
  const kase: Case = { width: 1280, language: "en", theme: "red" };
  await runCase(options("scroll-padding-into-view", kase), async (page) => {
    await openCompanies(page, kase.width);
    await expectRootScrolls(page, at(kase));
    const appbar = await appbarHeight(page);
    const target = catalogueCell(page);
    // Reviewer N2: the page can scroll far enough that the browser's max scroll cannot clamp it.
    const room = await target.evaluate((element, inset) => {
      const top = element.getBoundingClientRect().top + scrollY;
      return document.documentElement.scrollHeight - innerHeight - (top - inset);
    }, appbar);
    assert.ok(room >= 0, `${at(kase)}: the target cannot scroll to the app bar (room ${room})`);
    await target.evaluate((element) => element.scrollIntoView({ block: "start" }));
    const top = await topOf(target);
    assert.ok(Math.abs(top - appbar) <= 1, `${at(kase)}: target top ${top}, app bar ${appbar}`);
    await expectUnobscured(target, at(kase));
  });
}, 90_000);

test("s5 (390 px, zh, red): Tab inside the open ✦ panel keeps its title and Collapse", async () => {
  const kase: Case = { width: 390, language: "zh", theme: "red" };
  await runCase(options("scroll-padding-panel", kase), async (page) => {
    await page.setViewportSize({ width: kase.width, height: 844 });
    await page.goto(`${address}/#/management/cvp?company=DEFAULT`);
    await button(page, cvpZh["cvp.sample"]).click();
    await button(page, `✦ ${cvpZh["cvp.explain"]}`).click();
    const panel = interpretPanel(page, "zh");
    await demoSend(panel, "zh").click();
    await visible(panel.getByRole("article"));
    for (let step = 0; step < 3; step++) await page.keyboard.press("Tab");
    await expectPanelChrome(panel, `${at(kase)}, Tab in the panel`);
  });
}, 90_000);

test("s6 (390 px, zh, red): a fresh load starts at the top and does not overflow", async () => {
  const kase: Case = { width: 390, language: "zh", theme: "red" };
  await runCase(options("scroll-padding-load", kase), async (page) => {
    await openCompanies(page, kase.width);
    const top = await page.evaluate(() => document.scrollingElement?.scrollTop);
    assert.equal(top, 0, `${at(kase)}: first load scroll position`);
    await expectNoOverflow(page, at(kase));
  });
}, 90_000);
