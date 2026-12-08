// AI-16 AC10 (D1008): "✦ AI 解读这张订单" in real Chrome over a demo-AI server, by keyboard only.
// The test posts a two-line sales order (10 and 5 CONSULT) and invoices 4 of line 1; the student
// types the order number into the orders page's lookup, presses Enter, Tabs to ✦ and runs the demo.
// The answer quotes line 1's 6 left to invoice. At 1440 px (PANEL-01) the totals end left of the open
// panel and the lines table, which scrolls in its frame, ends at the panel; nothing overflows at
// 390 px; Esc returns the focus to ✦; nothing is written.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { afterAll, beforeAll, test, vi } from "vitest";
import type { Locator, Page } from "playwright";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { orderLabel } from "../../../web/src/ui/trade-order-labels.ts";
import {
  expectClear,
  expectFrameClear,
  expectNoOverflow,
  expectOverlay,
} from "../support/ai-interpret-layout.ts";
import { button, type Phase, runCase, type Theme } from "../support/business-events-gui.ts";
import {
  demoSend,
  expectAnswer,
  guardWrites,
  interpretPanel,
  teachingOn,
} from "../support/textbook-walkthrough.ts";
import { isFocused, tabTo } from "../support/textbook-walkthrough-keys.ts";
import { invoice, line, order, seedTradeTemplate } from "../support/trade-ledger.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";
import { httpSend } from "../support/trade-gui/seed.ts";

const phase: Phase = (name, started) => guiPhase("trade-order-interpret", name, started);
const log = diagnostics("trade-order-interpret");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
const opens = { zh: "✦ AI 解读这张订单", en: "✦ Interpret this order" } as const;
const left = { zh: "第 1 行未开票 6", en: "Line 1 has 6 to invoice" } as const;
const ORDER = "SO-AI16";
let address = "";
let filename = "";

const options = (name: string, language: Language, theme: Theme) =>
  ({ launching: harness.launching, phase, log, name, language, theme }) as const;

/** The sales order over HTTP, then a confirmed invoice of 4 on its line 1. */
async function seedOrder(send: ReturnType<typeof httpSend>) {
  const ordered = (lineId: string, quantity: string) => ({
    lineId,
    product: "CONSULT",
    taxCode: "VAT",
    quantity,
    unitPrice: "100.00",
    discountPercent: "0",
    taxableCharge: "0",
  });
  const lines = [ordered("OL1", "10"), ordered("OL2", "5")];
  await send(
    "POST",
    "/api/v1/trade/orders",
    order({ orderId: ORDER, side: "AR", party: "C1", lines }),
  );
  const day = "2026-01-20";
  const command = invoice({
    side: "AR",
    party: "C1",
    orderId: ORDER,
    accountingDate: day,
    documentDate: day,
    taxDate: day,
    lines: [line({ product: "CONSULT", quantity: "4", unitPrice: "100.00", orderLineId: "OL1" })],
  });
  const preview = await send("POST", "/api/v1/trade/invoices/preview", command);
  await send("POST", "/api/v1/trade/invoices", {
    command,
    fingerprint: preview.fingerprint,
    idempotencyKey: randomUUID(),
    confirmation: "POST",
  });
}

beforeAll(async () => {
  const started = performance.now();
  vi.stubEnv("AI_PROVIDER", "demo");
  filename = join(harness.directory, "trade-order-interpret.sqlite");
  await seedTradeTemplate(filename);
  address = await (await serveFile(harness.webRoot, servers, filename)).listen();
  await seedOrder(httpSend(address));
  phase("database", started);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

/** From the orders page: Tab to the lookup, type the order number and Enter; returns its view. */
async function lookUp(page: Page, language: Language) {
  await page.goto(`${address}/#/trade-orders?company=DEFAULT`);
  await tabTo(page, page.getByLabel(orderLabel(language, "tord.lookupId"), { exact: true }));
  await page.keyboard.type(ORDER);
  await page.keyboard.press("Enter");
  return page.locator(".tord-lookup-result .tord-order");
}

/** Tab to ✦ and Enter, run the demo by keys and check the answer; Esc closes, focus returns. */
async function interpretOrder(
  page: Page,
  {
    language,
    teaching,
    whileOpen,
  }: {
    language: Language;
    teaching: boolean;
    whileOpen: (view: Locator, panel: Locator) => Promise<void>;
  },
) {
  const guard = guardWrites(filename);
  try {
    const view = await lookUp(page, language);
    const opener = button(view, opens[language]);
    await guard.unchanged(`interpreting ${ORDER}`, async () => {
      await tabTo(page, opener);
      const [sent] = await Promise.all([
        page.waitForRequest((request) => request.url().endsWith("/api/v1/ai/interpret")),
        (async () => {
          await page.keyboard.press("Enter");
          await tabTo(page, demoSend(interpretPanel(page, language), language));
          await page.keyboard.press("Enter");
        })(),
      ]);
      assert.deepEqual(sent.postDataJSON().scope, { kind: "tradeOrder", orderId: ORDER });
      const panel = interpretPanel(page, language);
      await expectAnswer(panel, language, [left[language]], teaching);
      await whileOpen(view, panel);
      await tabTo(page, button(panel, interpretLabels[language].collapse));
      await page.keyboard.press("Escape");
      await panel.waitFor({ state: "detached" });
    });
    assert.ok(await isFocused(opener), "focus returns to ✦");
  } finally {
    guard.close();
  }
}

test("1440 px, zh red, teaching on: ✦ on a part-invoiced order clears its numbers and writes nothing", async () => {
  await runCase(options("trade-order-interpret-1440", "zh", "red"), async (page) => {
    await teachingOn(page, "zh", "red");
    await interpretOrder(page, {
      language: "zh",
      teaching: true,
      whileOpen: async (view, panel) => {
        await expectClear(view, panel, `${ORDER} totals`, ".kpi .value");
        const lines = { name: `${ORDER} lines`, cells: ".tord-amounts td" };
        await expectFrameClear(view.locator(".grid-wrap"), panel, lines);
        await expectNoOverflow(page, `${ORDER} at 1440 px`);
      },
    });
  });
}, 90_000);

test("390 px, en green, teaching off: ✦ on a part-invoiced order covers the page without overflow", async () => {
  await runCase(options("trade-order-interpret-390", "en", "green"), async (page) => {
    await page.setViewportSize({ width: 390, height: 1000 });
    await interpretOrder(page, {
      language: "en",
      teaching: false,
      whileOpen: async (view, panel) => {
        await expectOverlay(page, panel, 390);
        await expectNoOverflow(page, `${ORDER} at 390 px`);
        const width = await view.evaluate((element) => element.scrollWidth - element.clientWidth);
        assert.ok(width <= 0, `the order scrolls sideways by ${width} px`);
      },
    });
  });
}, 90_000);
