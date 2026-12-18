// LAYOUT-01 (D968): the app bar fits the viewport from 761 to 1179 px in real Chrome over a demo-AI
// server with the generated textbook samples. FA-5 (zh red, en green) at 1179, 1024, 800 and 761 px
// and MA-8 (en green) at 1024 and 761 px, with the ✦ panel closed and open: the page, `main` and the
// app bar do not overflow, the bar keeps one line, the current company stays at least 120 px wide,
// the five app bar controls keep their names and Tab order, and from 1024 px the preference text
// labels are laid out uncut. A ratio table only scrolls inside its own container. A wide-text
// fixture (en, 761 px) reproduces the Linux overflow that base fails with.
// UI-16 (D996) adds 1440 px to FA-5: at every width the "✦ Ask AI" button keeps one line at the
// baseline height (from 1024 px with its text shown); a long company name at 1024 px gives way
// with an ellipsis while the select keeps its name and a title with the full company. S73 ④a (b3):
// at 390 px the page does not overflow sideways (overlay scrollbars here; classic ones in the PR).
// D1279: up to 760 px the preference values stay whole and the company is ellipsized; up to 679 px
// (D1281) the bar has two rows (96 px), on every page, with the ✦ panel and sticky sidebar below it.
import { join } from "node:path";
import assert from "node:assert/strict";
import { afterAll, beforeAll, test, vi } from "vitest";
import type { Page } from "playwright";
import { MasterDataService } from "@erp/core/application";
import { ratioLabels } from "../../../web/src/ledger-reports/ratio-analysis-labels.ts";
import { processCostingEn } from "../../../web/src/management/process-costing-labels.ts";
import { companyEn, companyZh } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import {
  appbarWidths,
  expectAppbarFits,
  expectLabelsShown,
  expectPanelChrome,
  expectTableContained,
} from "../support/ai-interpret-layout.ts";
import * as fit from "../support/appbar-fit.ts";
import {
  button,
  type Phase,
  runCase,
  type T,
  type Theme,
  visible,
} from "../support/business-events-gui.ts";
import { migrateFile } from "../support/textbook-http.ts";
import { demoSend, generateSamples, interpretPanel } from "../support/textbook-walkthrough.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";
import { artifacts } from "../support/trade-gui/paths.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";

const phase: Phase = (name, started) => guiPhase("appbar-layout", name, started);
const log = diagnostics("appbar-layout");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
const open = { zh: companyZh["co.open"], en: companyEn["co.open"] };
// The company switcher's label (companies/app-company-switch.tsx).
const currentCompany = { zh: "当前公司", en: "Current company" };
let address = "";

/**
 * The wide-text fixture: extra letter spacing on every app bar text, standing in for a Linux font
 * wider than Chrome's default there (#681 used Verdana the same way). 1.2 px per glyph widens the
 * English bar by about the Verdana margin measured in the LAYOUT-01 task book, so base overflows
 * at 761 px and squeezes the company below 120 px.
 */
const WIDE_TEXT_SPACING = "1.2px";
const wideText = `.appbar, .appbar * { letter-spacing: ${WIDE_TEXT_SPACING} !important; }`;

const options = (name: string, language: Language, theme: Theme) =>
  ({ launching: harness.launching, phase, log, name, language, theme }) as const;

beforeAll(async () => {
  const started = performance.now();
  const filename = join(harness.directory, "appbar.sqlite");
  await migrateFile(filename);
  const store = createMasterDataStore({ filename });
  try {
    await new MasterDataService(store).initialize(2026);
  } finally {
    await store.close();
  }
  vi.stubEnv("AI_PROVIDER", "demo");
  address = await (await serveFile(harness.webRoot, servers, filename)).listen();
  await generateSamples(options("appbar-generate", "zh", "red"), address, filename);
  phase("database", started);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

type Sample = "FA-5" | "MA-8";
type Case = { sample: Sample; language: Language; theme: Theme; widths: readonly number[] };
/** Whether the page's ✦ panel is open. */
type State = "closed" | "open";

/** FA-5's ratio tables, by accessible name. */
const ratioTables = (language: Language) => {
  const l = ratioLabels(language);
  return [...Object.values(l.groups).map(([title]) => title), l.dupontTitle];
};

/** Opens `sample` from the companies list on its host company, and waits for its content. */
async function openSample(page: Page, { sample, language }: Case) {
  await page.goto(`${address}/#/companies`);
  const host = sample === "FA-5" ? '[href*="company="]' : "";
  await page.locator(`a[aria-label="${open[language]} ${sample}"]${host}`).click();
  const ready =
    sample === "FA-5"
      ? page.getByRole("table", { name: ratioTables(language)[0], exact: true })
      : page.locator(".process-costing-frame");
  await visible(ready);
}

/** Opens the page's ✦ panel and waits for the demo answer. */
async function openPanel(page: Page, { sample, language }: Case) {
  const opener =
    sample === "FA-5"
      ? { zh: "✦ AI 解读", en: "✦ AI interpret" }[language]
      : `✦ ${processCostingEn["processCosting.explain"]}`;
  await button(page, opener).click();
  const panel = interpretPanel(page, language);
  await demoSend(panel, language).click();
  await visible(panel.getByRole("article"));
}

/**
 * D968 ③: the five app bar controls by name, also where the compact bar hides their text labels,
 * and (with the panel closed, so ✦ is the bar's own button) in the Tab order of the markup.
 */
async function expectNamedInOrder(
  page: Page,
  t: T,
  language: Language,
  state: State,
  name: string,
) {
  const bar = page.locator(".appbar");
  const ask = bar.getByRole("button", { name: `✦ ${t("ai.ask")}`, exact: true });
  assert.equal(await ask.count(), 1, `${name}: ✦`);
  const named = [currentCompany[language], t("shell.language"), t("shell.theme")];
  named.push(t("shell.showTeachingExplanations"));
  for (const label of named)
    assert.equal(await bar.getByLabel(label, { exact: true }).count(), 1, `${name}: ${label}`);
  if (state === "open") return;
  await ask.focus();
  const order: string[] = [];
  for (let step = 0; step < 4; step++) {
    await page.keyboard.press("Tab");
    order.push(await page.evaluate(() => document.activeElement?.id ?? ""));
  }
  const ids = ["company", "language", "theme", "teaching"].map((id) => `workspace-${id}`);
  assert.deepEqual(order, ids, `${name}: Tab order from ✦`);
}

/** R3 shots (LAYOUT-01, UI-16): FA-5 zh 1440 and 1024 px and en 1440, 800 and 761 px, closed and open. */
const shots = new Set([
  "FA-5-zh-1440",
  "FA-5-en-1440",
  "FA-5-en-800",
  "FA-5-zh-1024",
  "FA-5-en-761",
]);

async function expectAt(page: Page, t: T, kase: Case, width: number, state: State) {
  await page.setViewportSize({ width, height: 900 });
  const name = `${kase.sample} ${kase.language} ${width} px, panel ${state}`;
  console.info(`appbar-layout ${name}: ${JSON.stringify(await appbarWidths(page))}`);
  const shot = `${kase.sample}-${kase.language}-${width}`;
  if (shots.has(shot)) {
    await page.screenshot({ path: join(artifacts, `appbar-layout-${shot}-${state}.png`) });
  }
  await expectAppbarFits(page, name);
  await expectNamedInOrder(page, t, kase.language, state, name);
  await fit.expectAskAiFits(page, t("ai.ask"), width, name);
  if (width >= 1024) await expectLabelsShown(page, name);
  if (kase.sample !== "FA-5") return;
  for (const table of ratioTables(kase.language)) {
    const located = page.getByRole("table", { name: table, exact: true });
    await expectTableContained(page, located, `${name}, ${table}`);
  }
}

const cases: readonly Case[] = [
  { sample: "FA-5", language: "zh", theme: "red", widths: [1440, 1179, 1024, 800, 761] },
  { sample: "FA-5", language: "en", theme: "green", widths: [1440, 1179, 1024, 800, 761] },
  { sample: "MA-8", language: "en", theme: "green", widths: [1024, 761] },
];

test.each(cases)(
  "$sample ($language, $theme): the app bar fits and stays readable, panel closed and open",
  async (kase) => {
    const name = `appbar-${kase.sample}-${kase.language}`;
    await runCase(options(name, kase.language, kase.theme), async (page, t) => {
      await openSample(page, kase);
      for (const width of kase.widths) await expectAt(page, t, kase, width, "closed");
      await page.setViewportSize({ width: 1440, height: 900 });
      await openPanel(page, kase);
      for (const width of kase.widths) await expectAt(page, t, kase, width, "open");
    });
  },
  90_000,
);

test("wide-text fixture (en, 761 px): the app bar still fits and keeps the company readable", async () => {
  const kase: Case = { sample: "FA-5", language: "en", theme: "green", widths: [761] };
  await runCase(options("appbar-wide-text", "en", "green"), async (page) => {
    await page.setViewportSize({ width: 761, height: 900 });
    await openSample(page, kase);
    await page.addStyleTag({ content: wideText });
    console.info(`appbar-layout wide text: ${JSON.stringify(await appbarWidths(page))}`);
    const path = join(artifacts, "appbar-layout-wide-text-en-761.png");
    await page.locator(".appbar").screenshot({ path });
    await expectAppbarFits(page, "wide text, en 761 px");
  });
}, 90_000);

/** UI-16 (D996) ②: a company whose name is far wider than the 1024 px app bar can show. */
const LONG = {
  code: "LONG",
  name: "Hangzhou Riverside Precision Instruments and Teaching Supplies Co., Ltd.",
};
let creating: Promise<Response> | undefined;
const createLong = () =>
  (creating ??= fetch(`${address}/api/v1/companies`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...LONG, currency: "CNY", scale: 2, year: 2026, closeMode: "annual" }),
  }));

type LongCase = { language: Language; theme: Theme; width: number; wide: boolean };

/** Opens the companies page at `width` with LONG selected; `wide` adds the wide-text fixture. */
async function openLong(page: Page, { width, wide }: LongCase) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(`${address}/#/companies?company=${LONG.code}`);
  await page
    .locator(`#workspace-company option[value="${LONG.code}"]`)
    .waitFor({ state: "attached" });
  if (wide) await page.addStyleTag({ content: wideText });
}

/** zh pairs with the red theme and en with green, as in the task book's test table. */
const long = (language: Language, width: number, wide = false): LongCase => {
  return { language, theme: language === "zh" ? "red" : "green", width, wide };
};
const longCases = [
  ...[1024, 390].flatMap((width) => [long("zh", width), long("en", width)]),
  ...[679, 680].map((width) => long("en", width)),
  long("zh", 760),
  ...[680, 390].map((width) => long("en", width, true)),
];

test.each(longCases)(
  "long company name ($language, $width px, wide text $wide): the bar fits, the company gives way",
  async (kase) => {
    const { language, theme, width, wide } = kase;
    assert.equal((await createLong()).status, 201, "the long-named company");
    const label = `${language}-${width}${wide ? "-wide" : ""}`;
    await runCase(options(`appbar-long-${label}`, language, theme), async (page, t) => {
      await openLong(page, kase);
      console.info(`appbar-layout long ${label}: ${JSON.stringify(await appbarWidths(page))}`);
      const path = join(artifacts, `appbar-layout-long-${label}.png`);
      await page.screenshot({ path });
      const name = `long company, ${label} px`;
      const full = `${LONG.code} · ${LONG.name}`;
      if (width <= 760) return fit.expectNarrowAppbar(page, width, full, name);
      await expectAppbarFits(page, name);
      await expectNamedInOrder(page, t, language, "closed", name);
      await fit.expectAskAiFits(page, t("ai.ask"), width, name);
      await fit.expectNamesEllipsized(page, full, name);
    });
  },
  90_000,
);

test("390 px (zh): the ✦ panel and the sticky sidebar start below the two-row app bar", async () => {
  const kase: Case = { sample: "FA-5", language: "zh", theme: "red", widths: [390] };
  await runCase(options("appbar-two-rows-panel", "zh", "red"), async (page, t) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await openSample(page, kase);
    await fit.expectTwoRowAppbar(page, "FA-5 zh 390 px");
    await expectNamedInOrder(page, t, "zh", "closed", "FA-5 zh 390 px");
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const top = (element: Element) => element.getBoundingClientRect().top;
    const sidebar = await page.locator(".sidebar").evaluate(top);
    assert.ok(Math.abs(sidebar - 96) < 0.5, `the scrolled sidebar (top ${sidebar}) sticks at 96`);
    await openPanel(page, kase);
    const panel = interpretPanel(page, "zh");
    await expectPanelChrome(panel, "FA-5 zh 390 px, panel open");
    const edge = await panel.evaluate(top);
    assert.ok(Math.abs(edge - 96) < 0.5, `the panel (top ${edge}) starts below the 96 px app bar`);
  });
}, 90_000);

test("390 px (en) overview, no company switch: the app bar still has two rows", async () => {
  await runCase(options("appbar-two-rows-overview", "en", "green"), async (page) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto(`${address}/#/`);
    await visible(page.locator(".overview-page:not(.overview-pending)"));
    assert.equal(await page.locator("#workspace-company").count(), 0, "no company switch");
    await fit.expectTwoRowAppbar(page, "overview en 390 px");
    await fit.expectPrefsUnclipped(page, "overview en 390 px");
  });
}, 90_000);
