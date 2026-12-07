// AI-14 AC8 (D981): a posted FA-1 journal's "✦ AI 解读" in real Chrome over a demo-AI server, by
// keyboard only. The student opens the generated FA-1 company's journals, switches to posted,
// opens step A2 (depreciation 200.00) and Tabs to ✦; the demo answer quotes 200.00, 1610 and
// 5300, the line plan's numbers end left of the open panel at 1440 px (PANEL-01), the page does
// not overflow at 390 px, Esc returns the focus to ✦, and nothing is written.
import assert from "node:assert/strict";
import { join } from "node:path";
import { afterAll, beforeAll, test, vi } from "vitest";
import type { Page } from "playwright";
import { MasterDataService } from "@erp/core/application";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { label, type Language } from "../../../web/src/ui/index.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { expectClear, expectNoOverflow, expectOverlay } from "../support/ai-interpret-layout.ts";
import { button, type Phase, runCase, type Theme } from "../support/business-events-gui.ts";
import { httpCall, migrateFile } from "../support/textbook-http.ts";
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

const phase: Phase = (name, started) => guiPhase("journal-interpret", name, started);
const log = diagnostics("journal-interpret");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
const opens = { zh: "✦ AI 解读", en: "✦ AI interpret" } as const;
const A2 = "TEXTBOOK:FA-1:A2";
let address = "";
let filename = "";
let host = "";
let journalId = "";

const options = (name: string, language: Language, theme: Theme) =>
  ({ launching: harness.launching, phase, log, name, language, theme }) as const;

beforeAll(async () => {
  const started = performance.now();
  filename = join(harness.directory, "journal-interpret.sqlite");
  await migrateFile(filename);
  const store = createMasterDataStore({ filename });
  try {
    await new MasterDataService(store).initialize(2026);
  } finally {
    await store.close();
  }
  vi.stubEnv("AI_PROVIDER", "demo");
  address = await (await serveFile(harness.webRoot, servers, filename)).listen();
  host = (await generateSamples(options("journal-generate", "zh", "red"), address, filename))[
    "FA-1"
  ];
  const page = await httpCall(address)(
    "GET",
    `/api/v1/journals?company=${host}&status=posted&limit=100`,
  );
  journalId = page.items.find((item: { sourceRef: string }) => item.sourceRef === A2).id;
  phase("database", started);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

/** From the journals page: posted (ArrowDown on the status select), then A2's detail, by keys. */
async function openA2(page: Page, language: Language) {
  await page.goto(`${address}/#/journals?company=${host}`);
  const status = page.getByRole("combobox", {
    name: label(language, "journal.title"),
    exact: true,
  });
  await tabTo(page, status);
  await page.keyboard.press("ArrowDown");
  const view = button(page, `${label(language, "journal.view")} ${A2}`);
  await tabTo(page, view);
  await page.keyboard.press("Enter");
  const heading = page.getByRole("heading", { name: `${A2} · 2026-01-31`, exact: true });
  return page.locator("section.jv-detail").filter({ has: heading });
}

/** Tab to ✦ and Enter, run the demo by keys and check the answer; Esc closes, focus returns. */
async function interpretA2(
  page: Page,
  {
    language,
    teaching,
    whileOpen,
  }: {
    language: Language;
    teaching: boolean;
    whileOpen: (panel: ReturnType<typeof interpretPanel>) => Promise<void>;
  },
) {
  const guard = guardWrites(filename);
  try {
    const detail = await openA2(page, language);
    const opener = button(detail, opens[language]);
    await guard.unchanged("interpreting A2", async () => {
      await tabTo(page, opener);
      const [sent] = await Promise.all([
        page.waitForRequest((request) => request.url().endsWith("/api/v1/ai/interpret")),
        (async () => {
          await page.keyboard.press("Enter");
          const panel = interpretPanel(page, language);
          await tabTo(page, demoSend(panel, language));
          await page.keyboard.press("Enter");
        })(),
      ]);
      assert.deepEqual(sent.postDataJSON().scope, { kind: "journalEntry", journalId });
      const panel = interpretPanel(page, language);
      await expectAnswer(panel, language, ["200.00", "1610", "5300"], teaching);
      await whileOpen(panel);
      await tabTo(page, button(panel, interpretLabels[language].collapse));
      await page.keyboard.press("Escape");
      await panel.waitFor({ state: "detached" });
    });
    assert.ok(await isFocused(opener), "focus returns to ✦");
  } finally {
    guard.close();
  }
}

test("1440 px, zh red, teaching on: ✦ on A2 clears the line plan's numbers and writes nothing", async () => {
  await runCase(options("journal-interpret-1440", "zh", "red"), async (page) => {
    await teachingOn(page, "zh", "red");
    await interpretA2(page, {
      language: "zh",
      teaching: true,
      whileOpen: async (panel) => {
        await expectClear(page.locator("section.jv-detail"), panel, "A2 line plan");
        await expectNoOverflow(page, "A2 at 1440 px");
      },
    });
  });
}, 90_000);

test("390 px, en green, teaching off: ✦ on A2 covers the page without overflow", async () => {
  await runCase(options("journal-interpret-390", "en", "green"), async (page) => {
    await page.setViewportSize({ width: 390, height: 1000 });
    await interpretA2(page, {
      language: "en",
      teaching: false,
      whileOpen: async (panel) => {
        await expectOverlay(page, panel, 390);
        await expectNoOverflow(page, "A2 at 390 px");
      },
    });
  });
}, 90_000);
