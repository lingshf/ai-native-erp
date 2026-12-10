// AI-28 AC6 (D1105): the rate page's per-row ✦ in real Chrome at 390 px over a demo-AI server, by
// keyboard only, zh/red with teaching and en/green without. JPY spot quoted per 100 is seeded through
// the FX service: March 10 v1 (5.00) corrected by v2 (5.10). The student reads the privacy line
// (word for word the panel disclosure's opening), Tabs to v1's ✦, sends from the panel and reads the
// demo answer quoting both versions; the valid-from, rate and status cells stay on one line, the
// page does not overflow, Esc returns the focus to that ✦, and nothing is written.
import assert from "node:assert/strict";
import { join } from "node:path";
import { afterAll, beforeAll, test, vi } from "vitest";
import type { Locator, Page } from "playwright";
import { FxService, MasterDataService } from "@erp/core/application";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { rateInterpretWords } from "../../../web/src/fx/rate-interpret-words.ts";
import { fxText } from "../../../web/src/ui/fx-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { expectNoOverflow, expectOverlay } from "../support/ai-interpret-layout.ts";
import { button, type Phase, runCase, type Theme } from "../support/business-events-gui.ts";
import { migrateFile } from "../support/textbook-http.ts";
import {
  demoSend,
  expectAnswer,
  expectTheme,
  guardWrites,
  interpretPanel,
  teachingOn,
} from "../support/textbook-walkthrough.ts";
import { isFocused, tabTo } from "../support/textbook-walkthrough-keys.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";
import { artifacts } from "../support/trade-gui/paths.ts";

const phase: Phase = (name, started) => guiPhase("fx-rate-interpret", name, started);
const log = diagnostics("fx-rate-interpret");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
const WIDTH = 390;
const DAY = "2026-03-10";
let address = "";
let filename = "";

beforeAll(async () => {
  const started = performance.now();
  filename = join(harness.directory, "fx-rate-interpret.sqlite");
  await migrateFile(filename);
  const store = createMasterDataStore({ filename });
  try {
    await new MasterDataService(store).initialize(2026);
    const fx = new FxService(store);
    await fx.registerCurrency("DEFAULT", { code: "JPY", scale: 0 });
    for (const rate of ["5.00", "5.10"])
      await fx.addRate("DEFAULT", {
        ...{ type: "spot", currency: "JPY", validFrom: DAY, rate, factor: 100, note: "" },
      });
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

/** How many lines a cell's text takes; 1 means nothing wrapped. */
const lines = (cell: Locator) =>
  cell.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size;
  });

/** The valid-from, rate and status cells of every row stay on one line each. */
async function expectCellsWhole(table: Locator) {
  for (const row of await table.locator("tbody tr").all())
    for (const column of [0, 2, 6]) {
      const cell = row.locator("td").nth(column);
      assert.equal(await lines(cell), 1, `${await cell.textContent()} stays on one line`);
    }
}

/** ✦ by keys on v1: the answer, the 390 px geometry, Esc and focus; nothing is written. */
async function interpretV1(page: Page, language: Language, teaching: boolean) {
  const words = rateInterpretWords[language];
  const table = page.getByRole("table", { name: fxText(language)("fx.rates") });
  await page.getByText(words.privacy, { exact: true }).waitFor();
  const opener = button(table, words.name(DAY, 1));
  const guard = guardWrites(filename);
  try {
    await guard.unchanged("interpreting JPY v1", async () => {
      await tabTo(page, opener);
      const [sent] = await Promise.all([
        page.waitForRequest((request) => request.url().endsWith("/api/v1/ai/interpret")),
        (async () => {
          await page.keyboard.press("Enter");
          await tabTo(page, demoSend(interpretPanel(page, language), language));
          await page.keyboard.press("Enter");
        })(),
      ]);
      assert.deepEqual(sent.postDataJSON().scope, {
        ...{ kind: "fxRate", type: "spot", currency: "JPY", validFrom: DAY, version: 1 },
        correctedByShown: 2,
      });
      const panel = interpretPanel(page, language);
      const disclosure = await panel.locator("details > summary").textContent();
      assert.ok(disclosure?.startsWith(words.privacy), "the page line opens the panel disclosure");
      await expectAnswer(panel, language, ["100 JPY", "5.00000000", "5.10000000"], teaching);
      await expectOverlay(page, panel, WIDTH);
      await expectNoOverflow(page, `rates at ${WIDTH} px`);
      await page.screenshot({
        path: join(artifacts, `fx-rate-interpret-${language}.png`),
        fullPage: true,
      });
      await tabTo(page, button(panel, interpretLabels[language].collapse));
      await page.keyboard.press("Escape");
      await panel.waitFor({ state: "detached" });
    });
    await expectCellsWhole(table);
    assert.ok(await isFocused(opener), "focus returns to the row's ✦");
  } finally {
    guard.close();
  }
}

const cases = [
  { language: "zh", theme: "red", teaching: true },
  { language: "en", theme: "green", teaching: false },
] as const satisfies readonly { language: Language; theme: Theme; teaching: boolean }[];

test.each(cases)(
  "390 px, $language $theme, teaching $teaching: a corrected JPY rate's ✦ explains it by keys",
  async ({ language, theme, teaching }) => {
    const name = `fx-rate-interpret-${language}`;
    await runCase(
      { launching: harness.launching, phase, log, name, language, theme },
      async (page) => {
        if (teaching) await teachingOn(page, language, theme);
        await page.setViewportSize({ width: WIDTH, height: 1000 });
        await page.goto(`${address}/#/fx-rates?currency=JPY`);
        await expectTheme(page, theme);
        await interpretV1(page, language, teaching);
      },
    );
  },
  120_000,
);
