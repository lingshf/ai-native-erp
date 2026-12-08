// AI-19 AC10 (D1026): "✦ AI 解读当前列表" on the order list in real Chrome over a demo-AI server, by
// keyboard only. The test writes four CNY orders into DEFAULT: one AR not invoiced (1,130.00), two
// AR partly invoiced (500.00 and 200.00) and one AP partly invoiced (90.00). The student applies
// the "partly invoiced" status and the AR direction with keys, Tabs to ✦ and runs the demo; the
// answer quotes the row count and the gross total added up from the rows the page shows (D1010
// ④). The list's figures end left of the open panel at 1440 px (PANEL-01), nothing overflows at
// 390 px, Esc returns the focus to ✦, and nothing is written.
import assert from "node:assert/strict";
import { join } from "node:path";
import { afterAll, beforeAll, test, vi } from "vitest";
import type { Locator, Page } from "playwright";
import { MasterDataService } from "@erp/core/application";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { orderLabel } from "../../../web/src/ui/trade-order-labels.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { type StoredOrder, writeOrders } from "../support/ai-interpret-order-list-http.ts";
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

const phase: Phase = (name, started) => guiPhase("order-list-interpret", name, started);
const log = diagnostics("order-list-interpret");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
const opens = { zh: "✦ AI 解读当前列表", en: "✦ Interpret this list" } as const;
let address = "";
let filename = "";

const options = (name: string, language: Language, theme: Theme) =>
  ({ launching: harness.launching, phase, log, name, language, theme }) as const;

/** One CNY order of one line at 13%: `gross` minor units, split into net and tax exactly. */
const order = (
  orderId: string,
  side: "AP" | "AR",
  invoicing: StoredOrder["invoicing"],
  gross: bigint,
): StoredOrder => ({
  orderId,
  side,
  party: side === "AP" ? "VENDOR" : "CUSTOMER",
  currency: "CNY",
  date: "2026-11-02",
  lines: [[(gross * 100n) / 113n, gross - (gross * 100n) / 113n, gross]],
  invoicing,
});

beforeAll(async () => {
  const started = performance.now();
  filename = join(harness.directory, "order-list-interpret.sqlite");
  await migrateFile(filename);
  const store = createMasterDataStore({ filename });
  try {
    await new MasterDataService(store).initialize(2026);
  } finally {
    await store.close();
  }
  writeOrders(
    filename,
    [
      order("SO-GUI-1", "AR", "none", 113_000n),
      order("SO-GUI-2", "AR", "partial", 50_000n),
      order("SO-GUI-3", "AR", "partial", 20_000n),
      order("PO-GUI-4", "AP", "partial", 9_000n),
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

const listBody = (page: Page) => page.locator("#tord-list-body");

/** Picks the `steps`-th option below "all" of the select labelled `key` with arrows only. */
async function pick(
  page: Page,
  language: Language,
  key: "tord.invoicing" | "tord.filterSide",
  steps: number,
) {
  const select = page.getByLabel(orderLabel(language, key), { exact: true });
  await tabTo(page, select);
  for (let step = 0; step < steps; step += 1) await page.keyboard.press("ArrowDown");
  return select.inputValue();
}

/** Applies "partly invoiced" and AR with keys only: Tab to each select, arrows, Tab to Apply. */
async function applyPartialSales(page: Page, language: Language) {
  await page.goto(`${address}/#/trade-orders?company=DEFAULT`);
  assert.equal(await pick(page, language, "tord.filterSide", 2), "AR");
  assert.equal(await pick(page, language, "tord.invoicing", 2), "partial");
  await tabTo(page, button(page, orderLabel(language, "tord.filterApply")));
  await page.keyboard.press("Enter");
  await page.waitForURL(/side=AR.*invoicing=partial|invoicing=partial.*side=AR/u);
}

/** The shown rows' count and gross total, in the demo answer's words. */
async function shownFigures(page: Page, language: Language) {
  const cells = listBody(page).locator("tbody tr td:nth-child(7)");
  await cells.nth(2).waitFor({ state: "detached" });
  await cells.nth(1).waitFor();
  const shown = (await cells.allInnerTexts()).map((text) => text.match(/[\d,]+\.\d{2}/u)?.[0]);
  assert.deepEqual(shown.sort(), ["200.00", "500.00"], "the page shows both partial AR orders");
  return language === "zh"
    ? ["销售 CNY 2 张，价税合计 700.00"]
    : ["AR CNY: 2 orders, gross 700.00"];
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
    await applyPartialSales(page, language);
    const figures = await shownFigures(page, language);
    const opener = button(page, opens[language]);
    await guard.unchanged("interpreting the order list", async () => {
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
        kind: "tradeOrderList",
        side: "AR",
        invoicing: "partial",
      });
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

test("1440 px, zh red, teaching on: ✦ on partly invoiced sales clears its figures, writes nothing", async () => {
  await runCase(options("order-list-interpret-1440", "zh", "red"), async (page) => {
    await teachingOn(page, "zh", "red");
    await interpretList(page, "zh", true, async (list, panel) => {
      await expectFrameClear(list, panel, { name: "order list", cells: "tbody td.num" });
      await expectNoOverflow(page, "order list at 1440 px");
    });
  });
}, 90_000);

test("390 px, en green, teaching off: ✦ on partly invoiced sales covers the page, no overflow", async () => {
  await runCase(options("order-list-interpret-390", "en", "green"), async (page) => {
    await page.setViewportSize({ width: 390, height: 1000 });
    await interpretList(page, "en", false, async (_list, panel) => {
      await expectOverlay(page, panel, 390);
      await expectNoOverflow(page, "order list at 390 px");
    });
  });
}, 90_000);
