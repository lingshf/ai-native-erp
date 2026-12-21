// AI-14 AC8 (D981): a posted FA-1 journal's "✦ AI 解读" in real Chrome over a demo-AI server, by
// keyboard only. The student opens the generated FA-1 company's journals, switches to posted,
// opens step A2 (depreciation 200.00) and Tabs to ✦; the demo answer quotes 200.00, 1610 and
// 5300, the line plan's numbers end left of the open panel at 1440 px (PANEL-01), the page does
// not overflow at 390 px, Esc returns the focus to ✦, and nothing is written.
import { join } from "node:path";
import { afterAll, beforeAll, test, vi } from "vitest";
import type { Page } from "playwright";
import { MasterDataService } from "@erp/core/application";
import type { Language } from "../../../web/src/ui/index.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { expectClear, expectNoOverflow, expectOverlay } from "../support/ai-interpret-layout.ts";
import { type Phase, runCase, type Theme } from "../support/business-events-gui.ts";
import {
  type InterpretExpected,
  interpretPostedJournal,
  type PostedJournal,
} from "../support/journal-interpret-gui.ts";
import { migrateFile } from "../support/textbook-http.ts";
import { generateSamples, teachingOn } from "../support/textbook-walkthrough.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";

const phase: Phase = (name, started) => guiPhase("journal-interpret", name, started);
const log = diagnostics("journal-interpret");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
let a2: PostedJournal;
let filename = "";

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
  const address = await (await serveFile(harness.webRoot, servers, filename)).listen();
  const hosts = await generateSamples(options("journal-generate", "zh", "red"), address, filename);
  a2 = {
    address,
    filename,
    host: hosts["FA-1"],
    sourceRef: "TEXTBOOK:FA-1:A2",
    date: "2026-01-31",
  };
  phase("database", started);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

/** A2's answer quotes its amount and both accounts. */
const interpretA2 = (page: Page, expected: Omit<InterpretExpected, "quotes">) =>
  interpretPostedJournal(page, a2, { ...expected, quotes: ["200.00", "1610", "5300"] });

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
