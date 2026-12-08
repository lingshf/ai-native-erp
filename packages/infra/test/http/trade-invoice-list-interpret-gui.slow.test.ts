// AI-18 AC10 (D1021): "✦ AI 解读当前列表" in real Chrome over a demo-AI server, by keyboard only.
// The test writes three CNY invoices into DEFAULT: two AR for one customer (1,130.00 overdue since
// 2026-10-31, 500.00 due 2099-12-31) and one AP. The student applies the AR direction filter with
// keys, Tabs to ✦ and runs the demo; the answer quotes the row count and the gross total added up
// from the rows the page shows (D1010 ④). The list's figures end left of the open panel at 1440 px
// (PANEL-01), nothing overflows at 390 px, Esc returns the focus to ✦, and nothing is written.
import assert from "node:assert/strict";
import { join } from "node:path";
import { afterAll, beforeAll, test, vi } from "vitest";
import type { Locator, Page } from "playwright";
import { MasterDataService } from "@erp/core/application";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { type Language, label } from "../../../web/src/ui/index.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import {
  customer,
  type Invoice,
  seedFixtureInvoices,
  vendor,
} from "../support/ai-interpret-invoice-list-data.ts";
import {
  expectFrameClear,
  expectNoOverflow,
  expectOverlay,
} from "../support/ai-interpret-layout.ts";
import { button, type Phase, runCase, type Theme } from "../support/business-events-gui.ts";
import { migrateFile } from "../support/textbook-http.ts";
import {
  demoSend,
  expectAnswer,
  guardWrites,
  interpretPanel,
  teachingOn,
} from "../support/textbook-walkthrough.ts";
import { isFocused, tabTo } from "../support/textbook-walkthrough-keys.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";

const phase: Phase = (name, started) => guiPhase("invoice-list-interpret", name, started);
const log = diagnostics("invoice-list-interpret");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
const opens = { zh: "✦ AI 解读当前列表", en: "✦ Interpret this list" } as const;
let address = "";
let filename = "";

const options = (name: string, language: Language, theme: Theme) =>
  ({ launching: harness.launching, phase, log, name, language, theme }) as const;

const invoice = (sequence: number, side: "AP" | "AR", dates: [string, string], gross: number) =>
  ({
    sequence,
    side,
    party: side === "AP" ? vendor : customer,
    currency: "CNY",
    accountingDate: dates[0],
    dueDate: dates[1],
    gross,
    status: "open",
    remaining: gross,
  }) satisfies Invoice;

beforeAll(async () => {
  const started = performance.now();
  filename = join(harness.directory, "invoice-list-interpret.sqlite");
  await migrateFile(filename);
  const store = createMasterDataStore({ filename });
  try {
    await new MasterDataService(store).initialize(2026);
    await seedFixtureInvoices(
      { filename, store },
      [
        invoice(1, "AR", ["2026-10-01", "2026-10-31"], 113_000),
        invoice(2, "AR", ["2026-11-20", "2099-12-31"], 50_000),
        invoice(3, "AP", ["2026-11-01", "2026-12-01"], 20_000),
      ],
      [],
    );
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

const listRegion = (page: Page, language: Language) =>
  page.getByRole("region", { name: label(language, "tinv.list"), exact: true });

/** Applies the AR direction with keys only: Tab to the select, arrow to AR, Tab to Apply, Enter. */
async function applySales(page: Page, language: Language) {
  await page.goto(`${address}/#/trade-invoices?company=DEFAULT`);
  const side = page.getByLabel(label(language, "tinv.filter.side"), { exact: true });
  await tabTo(page, side);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  assert.equal(await side.inputValue(), "AR");
  await tabTo(page, button(page, label(language, "tinv.filter.apply")));
  await page.keyboard.press("Enter");
  await page.waitForURL(/side=AR/u);
}

/** The AR rows' count and gross total as the list shows them, in the demo answer's words. */
async function shownFigures(page: Page, language: Language) {
  const cells = listRegion(page, language).locator("tbody tr[aria-rowindex] td:last-child");
  await cells.nth(2).waitFor({ state: "detached" });
  await cells.nth(1).waitFor();
  const shown = (await cells.allInnerTexts()).map((text) => text.match(/[\d,]+\.\d{2}/u)?.[0]);
  assert.deepEqual(shown.sort(), ["1,130.00", "500.00"], "the page shows both AR invoices");
  return language === "zh"
    ? ["应收 CNY 2 张", "含税合计 1,630.00"]
    : ["2 invoices", "gross 1,630.00"];
}

/** Tab to ✦ and Enter, run the demo by keys and check the answer; Esc closes, focus returns. */
async function interpretList(
  page: Page,
  language: Language,
  teaching: boolean,
  whileOpen: (list: Locator, panel: Locator) => Promise<void>,
) {
  const guard = guardWrites(filename);
  try {
    await applySales(page, language);
    const figures = await shownFigures(page, language);
    const opener = button(page, opens[language]);
    await guard.unchanged("interpreting the invoice list", async () => {
      await tabTo(page, opener);
      const [sent] = await Promise.all([
        page.waitForRequest((request) => request.url().endsWith("/api/v1/ai/interpret")),
        (async () => {
          await page.keyboard.press("Enter");
          await tabTo(page, demoSend(interpretPanel(page, language), language));
          await page.keyboard.press("Enter");
        })(),
      ]);
      assert.deepEqual(sent.postDataJSON().scope, { kind: "tradeInvoiceList", side: "AR" });
      const panel = interpretPanel(page, language);
      await expectAnswer(panel, language, figures, teaching);
      await whileOpen(listRegion(page, language), panel);
      await tabTo(page, button(panel, interpretLabels[language].collapse));
      await page.keyboard.press("Escape");
      await panel.waitFor({ state: "detached" });
    });
    assert.ok(await isFocused(opener), "focus returns to ✦");
  } finally {
    guard.close();
  }
}

test("1440 px, zh red, teaching on: ✦ on the AR list clears its figures and writes nothing", async () => {
  await runCase(options("invoice-list-interpret-1440", "zh", "red"), async (page) => {
    await teachingOn(page, "zh", "red");
    await interpretList(page, "zh", true, async (list, panel) => {
      await expectFrameClear(list, panel, { name: "invoice list", cells: "tbody td:last-child" });
      await expectNoOverflow(page, "invoice list at 1440 px");
    });
  });
}, 90_000);

test("390 px, en green, teaching off: ✦ on the AR list covers the page without overflow", async () => {
  await runCase(options("invoice-list-interpret-390", "en", "green"), async (page) => {
    await page.setViewportSize({ width: 390, height: 1000 });
    await interpretList(page, "en", false, async (_list, panel) => {
      await expectOverlay(page, panel, 390);
      await expectNoOverflow(page, "invoice list at 390 px");
    });
  });
}, 90_000);
