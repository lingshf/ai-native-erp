// PANEL-01 (D947): the ✦ AI interpretation panel no longer covers the number columns, in real
// Chrome over a demo-AI server with the generated textbook samples. From 1180 px the open panel
// takes its width out of the content: FA-5's four ratio tables (zh red, en green) and MA-8's
// comparison (en) end left of it, the page does not overflow, and closing gives the width back.
// Below 1180 px (1179, 1024, 390) the panel covers the content as before, and Esc or Collapse
// returns the focus to ✦. #1058: the side-by-side tables of FA-30 (creditor, debtor) and MA-1
// (CVP result, sensitivity), zh red and en green, keep every amount in view, unscrolled, beside
// the open panel at 1440 px and 1180 px. UI-22 (D1270): on FA-35 with the teaching notes on, the
// panel title and Collapse stay in view at 1440 × 900, 768 and 1000 while only the panel body
// scrolls to the answer's first and last lines; the keyboard reaches Collapse and Esc closes.
import { join } from "node:path";
import assert from "node:assert/strict";
import { afterAll, beforeAll, test, vi } from "vitest";
import type { Locator, Page } from "playwright";
import { MasterDataService } from "@erp/core/application";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { debtRestructuringZh } from "../../../web/src/debt-restructuring/debt-restructuring-labels.ts";
import { debtRestructuringEn } from "../../../web/src/debt-restructuring/debt-restructuring-labels-en.ts";
import { errorCorrectionZh } from "../../../web/src/error-correction/error-correction-labels.ts";
import { errorCorrectionEn } from "../../../web/src/error-correction/error-correction-labels-en.ts";
import { cvpEn, cvpZh } from "../../../web/src/management/cvp-labels.ts";
import { ratioLabels } from "../../../web/src/ledger-reports/ratio-analysis-labels.ts";
import { processCostingEn } from "../../../web/src/management/process-costing-labels.ts";
import { companyEn, companyZh } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import {
  expectAnswerReachable,
  expectClear,
  expectFrameClear,
  expectInView,
  expectNoOverflow,
  expectOverlay,
  expectPanelChrome,
  mainRight,
  YIELD_FROM,
} from "../support/ai-interpret-layout.ts";
import {
  button,
  type Phase,
  runCase,
  type Theme,
  visible,
} from "../support/business-events-gui.ts";
import { migrateFile } from "../support/textbook-http.ts";
import {
  demoSend,
  generateSamples,
  interpretPanel,
  teachingOn,
} from "../support/textbook-walkthrough.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";

const phase: Phase = (name, started) => guiPhase("ai-interpret-layout", name, started);
const log = diagnostics("ai-interpret-layout");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
const open = { zh: companyZh["co.open"], en: companyEn["co.open"] };
const interpret = { zh: "✦ AI 解读", en: "✦ AI interpret" };
let address = "";

const options = (name: string, language: Language, theme: Theme) =>
  ({ launching: harness.launching, phase, log, name, language, theme }) as const;

beforeAll(async () => {
  const started = performance.now();
  const filename = join(harness.directory, "layout.sqlite");
  await migrateFile(filename);
  const store = createMasterDataStore({ filename });
  try {
    await new MasterDataService(store).initialize(2026);
  } finally {
    await store.close();
  }
  vi.stubEnv("AI_PROVIDER", "demo");
  address = await (await serveFile(harness.webRoot, servers, filename)).listen();
  await generateSamples(options("layout-generate", "zh", "red"), address, filename);
  phase("database", started);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

/**
 * Opens `sample` from the companies list, as a student would. The link renders before the host
 * company loads; a ledger sample waits for `company=` so it does not land on DEFAULT.
 */
async function openSample(page: Page, language: Language, sample: string, ledger = false) {
  await page.goto(`${address}/#/companies`);
  const href = ledger ? '[href*="company="]' : "";
  await page.locator(`a[aria-label="${open[language]} ${sample}"]${href}`).click();
}

/** Opens the panel from `opener` and waits for the demo answer. */
async function openAnswer(page: Page, language: Language, opener: Locator) {
  await opener.click();
  const panel = interpretPanel(page, language);
  await demoSend(panel, language).click();
  await visible(panel.getByRole("article"));
  return panel;
}

const ratioTables = (language: Language) => {
  const l = ratioLabels(language);
  return [...Object.values(l.groups).map(([title]) => title), l.dupontTitle];
};

/** FA-5 at each width of D947 ④: from YIELD_FROM the numbers clear the panel, below it covers. */
const fa5Cases = [
  { language: "zh", theme: "red", widths: [1440, YIELD_FROM, YIELD_FROM - 1] },
  { language: "en", theme: "green", widths: [1440] },
] as const;

async function expectFa5At(page: Page, panel: Locator, language: Language, width: number) {
  await page.setViewportSize({ width, height: 1000 });
  if (width < YIELD_FROM) return await expectOverlay(page, panel, width);
  for (const name of ratioTables(language)) {
    const table = page.getByRole("table", { name, exact: true });
    await expectClear(table, panel, `${name} at ${width} px`);
  }
  await expectNoOverflow(page, `FA-5 at ${width} px`);
}

test.each(fa5Cases)(
  "FA-5 ($language, $theme): the ratio numbers clear the open panel from 1180 px",
  async ({ language, theme, widths }) => {
    await runCase(options(`layout-fa5-${language}`, language, theme), async (page) => {
      await openSample(page, language, "FA-5", true);
      await visible(page.getByRole("table", { name: ratioTables(language)[0], exact: true }));
      const before = await mainRight(page);
      const panel = await openAnswer(page, language, button(page, interpret[language]));
      for (const width of widths) await expectFa5At(page, panel, language, width);
      await page.setViewportSize({ width: 1440, height: 1000 });
      await button(panel, interpretLabels[language].collapse).click();
      await panel.waitFor({ state: "detached" });
      const after = await mainRight(page);
      assert.ok(Math.abs(after - before) <= 1, `main ends at ${after} again, was ${before}`);
    });
  },
  90_000,
);

test("MA-8 (en, green): the comparison ends at the open panel at 1440 px", async () => {
  await runCase(options("layout-ma8", "en", "green"), async (page) => {
    await openSample(page, "en", "MA-8");
    const opener = button(page, `✦ ${processCostingEn["processCosting.explain"]}`);
    const panel = await openAnswer(page, "en", opener);
    await expectFrameClear(page.locator(".process-costing-frame"), panel);
    await expectNoOverflow(page, "MA-8 at 1440 px");
  });
}, 90_000);

const hasFocus = (target: Locator) =>
  target.evaluate((element) => element === document.activeElement);

/** UI-22 (D1270): N2 was seen at 1440 × 900 (Demo shot 112), so that height comes first. */
const chromeHeights = [900, 768, 1000];
const errorCorrection = { zh: errorCorrectionZh, en: errorCorrectionEn };

/**
 * At 1440 × 768: Shift+Tab climbs from the question through the scope summary to Collapse, with
 * no stop for the scrolling body; Esc on the answer closes the panel and returns the focus to ✦.
 */
async function expectPanelKeys(page: Page, panel: Locator, opener: Locator, language: Language) {
  await page.setViewportSize({ width: 1440, height: 768 });
  await panel.getByRole("textbox").focus();
  const stops = [panel.locator("summary"), button(panel, interpretLabels[language].collapse)];
  for (const [index, stop] of stops.entries()) {
    await page.keyboard.press("Shift+Tab");
    assert.equal(await hasFocus(stop), true, `Shift+Tab ${index + 1} reaches the expected stop`);
  }
  await expectPanelChrome(panel, "768 px with Collapse focused");
  await panel.getByRole("article").focus();
  await page.keyboard.press("Escape");
  await panel.waitFor({ state: "detached" });
  assert.equal(await hasFocus(opener), true, "Esc on the answer returns the focus to ✦");
}

test.each([
  { language: "zh", theme: "red" },
  { language: "en", theme: "green" },
] as const)(
  "FA-35 ($language, $theme): the title and Collapse stay in view; the answer scrolls end to end",
  async ({ language, theme }) => {
    await runCase(options(`layout-chrome-${language}`, language, theme), async (page) => {
      await teachingOn(page, language, theme);
      await page.setViewportSize({ width: 1440, height: 900 });
      await openSample(page, language, "FA-35");
      const opener = button(page, errorCorrection[language]["erc.explain"]);
      const panel = await openAnswer(page, language, opener);
      await expectPanelChrome(panel, "900 px as the answer takes the focus");
      for (const height of chromeHeights) {
        await page.setViewportSize({ width: 1440, height });
        await expectPanelChrome(panel, `${height} px`);
        await expectAnswerReachable(panel, `${height} px`);
        if (height === 768) await expectNoOverflow(page, "768 px with the panel open");
      }
      await expectPanelKeys(page, panel, opener, language);
    });
  },
  90_000,
);

/** #1058: two tables side by side beside the open panel; no amount may be cut by its frame. */
const sideBySide = (language: Language) => {
  const dr = { zh: debtRestructuringZh, en: debtRestructuringEn }[language];
  const cvp = { zh: cvpZh, en: cvpEn }[language];
  return [
    {
      sample: "FA-30",
      ledger: true,
      opener: dr["dr.explain"],
      tables: [dr["dr.creditor"], dr["dr.debtor"]],
    },
    {
      sample: "MA-1",
      ledger: false,
      opener: `✦ ${cvp["cvp.explain"]}`,
      tables: [cvp["cvp.result"], cvp["cvp.sensitivity"]],
    },
  ];
};

test.each([
  { language: "zh", theme: "red" },
  { language: "en", theme: "green" },
] as const)(
  "FA-30 and MA-1 ($language, $theme): every amount of the side-by-side tables is in view",
  async ({ language, theme }) => {
    await runCase(options(`layout-sides-${language}`, language, theme), async (page) => {
      const table = (name: string) => page.getByRole("table", { name, exact: true });
      for (const { sample, ledger, opener, tables } of sideBySide(language)) {
        await page.setViewportSize({ width: 1440, height: 1000 });
        await openSample(page, language, sample, ledger);
        await visible(table(tables[0]));
        const panel = await openAnswer(page, language, button(page, opener));
        for (const width of [1440, YIELD_FROM]) {
          await page.setViewportSize({ width, height: 1000 });
          for (const name of tables)
            await expectInView(table(name), panel, `${name} at ${width} px`);
          await expectNoOverflow(page, `${sample} at ${width} px`);
        }
        await button(panel, interpretLabels[language].collapse).click();
        await panel.waitFor({ state: "detached" });
      }
    });
  },
  90_000,
);

/** The two ways to close the panel; each must hand the focus back to ✦. */
const closers = [
  { name: "Esc", close: (page: Page) => page.keyboard.press("Escape") },
  {
    name: "Collapse",
    close: (page: Page) => button(interpretPanel(page, "zh"), interpretLabels.zh.collapse).click(),
  },
];

test.each([1024, 390])(
  "%i px: the panel covers the content as before; Esc and Collapse return the focus to ✦",
  async (width) => {
    await runCase(options(`layout-overlay-${width}`, "zh", "red"), async (page) => {
      await page.setViewportSize({ width, height: 844 });
      await openSample(page, "zh", "FA-5", true);
      const opener = button(page, interpret.zh);
      for (const { name, close } of closers) {
        await opener.click();
        const panel = interpretPanel(page, "zh");
        await visible(panel);
        await expectOverlay(page, panel, width);
        await expectPanelChrome(panel, `${width} px`);
        if (width === 390) await expectNoOverflow(page, "390 px with the panel open");
        await close(page);
        await panel.waitFor({ state: "detached" });
        assert.equal(await hasFocus(opener), true, `${name} returns the focus to ✦`);
      }
    });
  },
  90_000,
);
