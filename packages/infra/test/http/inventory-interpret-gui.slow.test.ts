// AI-15 AC9 (D995): FA-2's NOTEBOOK "✦ AI 解读这项存货" in real Chrome over a demo-AI server, by
// keyboard only. The student opens the generated FA-2 company's inventory, opens NOTEBOOK's
// detail and Tabs to ✦; the demo answer quotes 600.00, the detail's numbers end left of the open
// panel at 1440 px (PANEL-01), nothing overflows at 390 px, Esc returns the focus to ✦ with the
// detail still open, and nothing is written.
import assert from "node:assert/strict";
import { join } from "node:path";
import { afterAll, beforeAll, test, vi } from "vitest";
import type { Locator, Page } from "playwright";
import { MasterDataService } from "@erp/core/application";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { inventoryText } from "../../../web/src/ui/inventory-labels.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { expectClear, expectNoOverflow, expectOverlay } from "../support/ai-interpret-layout.ts";
import { button, type Phase, runCase, type Theme } from "../support/business-events-gui.ts";
import { migrateFile } from "../support/textbook-http.ts";
import {
  demoSend,
  expectAnswer,
  generateSamples,
  guardWrites,
  interpretPanel,
  teachingOn,
} from "../support/textbook-walkthrough.ts";
import { isFocused, tabTo } from "../support/textbook-walkthrough-keys.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";

const phase: Phase = (name, started) => guiPhase("inventory-interpret", name, started);
const log = diagnostics("inventory-interpret");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
const opens = { zh: "✦ AI 解读这项存货", en: "✦ Interpret this item" } as const;
const NOTEBOOK = "NOTEBOOK";
let address = "";
let filename = "";
let host = "";

const options = (name: string, language: Language, theme: Theme) =>
  ({ launching: harness.launching, phase, log, name, language, theme }) as const;

beforeAll(async () => {
  const started = performance.now();
  filename = join(harness.directory, "inventory-interpret.sqlite");
  await migrateFile(filename);
  const store = createMasterDataStore({ filename });
  try {
    await new MasterDataService(store).initialize(2026);
  } finally {
    await store.close();
  }
  vi.stubEnv("AI_PROVIDER", "demo");
  address = await (await serveFile(harness.webRoot, servers, filename)).listen();
  host = (await generateSamples(options("inventory-generate", "zh", "red"), address, filename))[
    "FA-2"
  ];
  phase("database", started);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

/** From the inventory page: Tab to NOTEBOOK's row and Enter; returns the detail dialog. */
async function openNotebook(page: Page, language: Language) {
  await page.goto(`${address}/#/inventory?company=${host}`);
  const t = inventoryText(language);
  await tabTo(page, button(page, `${t("inv.open")} ${NOTEBOOK}`));
  await page.keyboard.press("Enter");
  const title = t("inv.detail.title", { product: NOTEBOOK });
  return page.getByRole("dialog", { name: title, exact: true });
}

/** Tab to ✦ and Enter, run the demo by keys and check the answer; Esc closes, focus returns. */
async function interpretNotebook(
  page: Page,
  {
    language,
    teaching,
    whileOpen,
  }: {
    language: Language;
    teaching: boolean;
    whileOpen: (detail: Locator, panel: Locator) => Promise<void>;
  },
) {
  const guard = guardWrites(filename);
  try {
    const detail = await openNotebook(page, language);
    const opener = button(detail, opens[language]);
    await guard.unchanged("interpreting NOTEBOOK", async () => {
      await tabTo(page, opener);
      const [sent] = await Promise.all([
        page.waitForRequest((request) => request.url().endsWith("/api/v1/ai/interpret")),
        (async () => {
          await page.keyboard.press("Enter");
          await tabTo(page, demoSend(interpretPanel(page, language), language));
          await page.keyboard.press("Enter");
        })(),
      ]);
      assert.deepEqual(sent.postDataJSON().scope, { kind: "inventoryItem", product: NOTEBOOK });
      const panel = interpretPanel(page, language);
      await expectAnswer(panel, language, ["600.00"], teaching);
      await whileOpen(detail, panel);
      await tabTo(page, button(panel, interpretLabels[language].collapse));
      await page.keyboard.press("Escape");
      await panel.waitFor({ state: "detached" });
    });
    assert.ok(await isFocused(opener), "focus returns to ✦");
    assert.ok(await detail.isVisible(), "Esc closes only the panel");
  } finally {
    guard.close();
  }
}

test("1440 px, zh red, teaching on: ✦ on NOTEBOOK clears the detail's numbers and writes nothing", async () => {
  await runCase(options("inventory-interpret-1440", "zh", "red"), async (page) => {
    await teachingOn(page, "zh", "red");
    await interpretNotebook(page, {
      language: "zh",
      teaching: true,
      whileOpen: async (detail, panel) => {
        await expectClear(detail, panel, "NOTEBOOK detail");
        await expectNoOverflow(page, "NOTEBOOK at 1440 px");
      },
    });
  });
}, 90_000);

test("390 px, en green, teaching off: ✦ on NOTEBOOK covers the page without overflow", async () => {
  await runCase(options("inventory-interpret-390", "en", "green"), async (page) => {
    await page.setViewportSize({ width: 390, height: 1000 });
    await interpretNotebook(page, {
      language: "en",
      teaching: false,
      whileOpen: async (detail, panel) => {
        await expectOverlay(page, panel, 390);
        await expectNoOverflow(page, "NOTEBOOK at 390 px");
        const width = await detail.evaluate((element) => element.scrollWidth - element.clientWidth);
        assert.ok(width <= 0, `the detail scrolls sideways by ${width} px`);
      },
    });
  });
}, 90_000);
