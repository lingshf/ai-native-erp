// AI-20 AC10 (D1032): "✦ AI 解读当前列表" on the quote list in real Chrome over a demo-AI server, by
// keyboard only. The test writes three CNY quotes into DEFAULT: one open until 2099 (1,130.00), one
// converted to an order (500.00) and one expired in 2020 (200.00). The student Tabs to ✦ and runs
// the demo; the answer quotes the quote count and the gross total added up from the rows the page
// shows, and the open quote's figures by its badge (D1010 ④). The list's figures end left of the
// open panel at 1440 px (PANEL-01), nothing overflows at 390 px, Esc returns the focus to ✦, and
// nothing is written.
import assert from "node:assert/strict";
import { join } from "node:path";
import { afterAll, beforeAll, test, vi } from "vitest";
import type { Locator, Page } from "playwright";
import { MasterDataService } from "@erp/core/application";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { quoteLabel } from "../../../web/src/ui/trade-quote-labels.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { type StoredQuote, writeQuotes } from "../support/ai-interpret-quote-list-http.ts";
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

const phase: Phase = (name, started) => guiPhase("quote-list-interpret", name, started);
const log = diagnostics("quote-list-interpret");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
const opens = { zh: "✦ AI 解读当前列表", en: "✦ Interpret this list" } as const;
let address = "";
let filename = "";

const options = (name: string, language: Language, theme: Theme) =>
  ({ launching: harness.launching, phase, log, name, language, theme }) as const;

/** One CNY quote of one line at 13%: `gross` minor units, split into net and tax exactly. */
const quote = (quoteId: string, validUntil: string, gross: bigint, orderId?: string) =>
  ({
    quoteId,
    currency: "CNY",
    quoteDate: "2020-01-02",
    validUntil,
    lines: [[(gross * 100n) / 113n, gross - (gross * 100n) / 113n, gross]],
    ...(orderId ? { orderId } : {}),
  }) satisfies StoredQuote;

beforeAll(async () => {
  const started = performance.now();
  filename = join(harness.directory, "quote-list-interpret.sqlite");
  await migrateFile(filename);
  const store = createMasterDataStore({ filename });
  try {
    await new MasterDataService(store).initialize(2026);
  } finally {
    await store.close();
  }
  writeQuotes(
    filename,
    [
      quote("QT-GUI-1", "2099-12-31", 113_000n),
      quote("QT-GUI-2", "2099-12-31", 50_000n, "SO-GUI-2"),
      quote("QT-GUI-3", "2020-01-31", 20_000n),
    ],
    "DEFAULT",
  );
  vi.stubEnv("AI_PROVIDER", "demo");
  address = await (await serveFile(harness.webRoot, servers, filename)).listen();
  phase("database", started);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

const listBody = (page: Page) => page.locator("#tquo-list-body");
const minorOf = (amount: string) => BigInt(amount.replace(/[,.]/gu, ""));
const shownAmount = (minor: bigint) =>
  `${(minor / 100n).toLocaleString("en-US")}.${String(minor % 100n).padStart(2, "0")}`;

/** The shown rows' count and gross total, and the open row's gross, in the demo answer's words. */
async function shownFigures(page: Page, language: Language) {
  const rows = listBody(page).locator("tbody tr");
  await rows.nth(2).waitFor();
  const cells = async (column: number) => rows.locator(`td:nth-child(${column})`).allInnerTexts();
  const gross = (await cells(6)).map((text) => text.match(/[\d,]+\.\d{2}/u)?.[0] ?? "");
  const badges = await cells(7);
  assert.equal(gross.length, 3, "the page shows all three quotes");
  const total = shownAmount(gross.reduce((sum, amount) => sum + minorOf(amount), 0n));
  const isOpen = (badge: string) => badge.includes(quoteLabel(language, "tquo.status.open"));
  assert.equal(badges.filter(isOpen).length, 1, `one open quote: ${badges.join(" | ")}`);
  const open = gross[badges.findIndex(isOpen)] ?? "";
  return language === "zh"
    ? [`CNY 3 张，价税合计 ${total}`, `有效 1 张 ${open}`]
    : [`CNY: 3 quotes, gross ${total}`, `open 1 (${open})`];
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
    await page.goto(`${address}/#/trade-quotes?company=DEFAULT`);
    const figures = await shownFigures(page, language);
    const opener = button(page, opens[language]);
    await guard.unchanged("interpreting the quote list", async () => {
      await tabTo(page, opener);
      const [sent] = await Promise.all([
        page.waitForRequest((request) => request.url().endsWith("/api/v1/ai/interpret")),
        (async () => {
          await page.keyboard.press("Enter");
          await tabTo(page, demoSend(interpretPanel(page, language), language));
          await page.keyboard.press("Enter");
        })(),
      ]);
      assert.deepEqual(sent.postDataJSON().scope, { kind: "tradeQuoteList" });
      const panel = interpretPanel(page, language);
      await expectAnswer(panel, language, figures, teaching);
      await whileOpen(listBody(page), panel);
      await tabTo(page, button(panel, interpretLabels[language].collapse));
      await page.keyboard.press("Escape");
      await panel.waitFor({ state: "detached" });
    });
    assert.ok(await isFocused(opener), "focus returns to ✦");
  } finally {
    guard.close();
  }
}

test("1440 px, zh red, teaching on: ✦ on the quote list clears its figures, writes nothing", async () => {
  await runCase(options("quote-list-interpret-1440", "zh", "red"), async (page) => {
    await teachingOn(page, "zh", "red");
    await interpretList(page, "zh", true, async (list, panel) => {
      await expectFrameClear(list, panel, { name: "quote list", cells: "tbody td.num" });
      await expectNoOverflow(page, "quote list at 1440 px");
    });
  });
}, 90_000);

test("390 px, en green, teaching off: ✦ on the quote list covers the page, no overflow", async () => {
  await runCase(options("quote-list-interpret-390", "en", "green"), async (page) => {
    await page.setViewportSize({ width: 390, height: 1000 });
    await interpretList(page, "en", false, async (_list, panel) => {
      await expectOverlay(page, panel, 390);
      await expectNoOverflow(page, "quote list at 390 px");
    });
  });
}, 90_000);
