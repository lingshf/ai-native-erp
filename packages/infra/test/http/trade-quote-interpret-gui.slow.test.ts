// AI-17 AC10 (D1012): "✦ AI 解读这张报价" in real Chrome over a demo-AI server, by keyboard only.
// The test saves one open two-line quote in the generated FA-2 company (10 and 5 NOTEBOOK at 10.00,
// 13 % VAT: 169.50 gross, valid until 2099-12-31 so it stays open on the server's real business
// day). The student opens it from the quote list and Tabs to ✦; the demo answer quotes the
// "valid until" date and gross total read off the page (D1010 ④), the detail's figures end left of
// the open panel at 1440 px (PANEL-01), nothing overflows at 390 px, Esc returns the focus to ✦
// with the detail still open, and nothing is written.
import assert from "node:assert/strict";
import { join } from "node:path";
import { afterAll, beforeAll, test, vi } from "vitest";
import type { Locator, Page } from "playwright";
import { MasterDataService } from "@erp/core/application";
import { fa2Merchandising } from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { quoteLabel } from "../../../web/src/ui/trade-quote-labels.ts";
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

const phase: Phase = (name, started) => guiPhase("quote-interpret", name, started);
const log = diagnostics("quote-interpret");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
const opens = { zh: "✦ AI 解读这张报价", en: "✦ Interpret this quote" } as const;
const QUOTE = "QT-AI17";
let address = "";
let filename = "";
let host = "";

const options = (name: string, language: Language, theme: Theme) =>
  ({ launching: harness.launching, phase, log, name, language, theme }) as const;

const line = (lineId: string, quantity: string) => ({
  lineId,
  product: fa2Merchandising.product.code,
  taxCode: fa2Merchandising.taxCode.code,
  quantity,
  unitPrice: "10.00",
  discountPercent: "0",
  taxableCharge: "0",
});

/** Saves the open two-line quote for FA-2's customer through the API. */
async function saveQuote() {
  const customer = fa2Merchandising.parties.find((party) => party.side === "AR");
  await httpCall(address)("POST", "/api/v1/trade/quotes", {
    company: host,
    quoteId: QUOTE,
    party: customer?.code,
    currency: "CNY",
    quoteDate: "2026-01-20",
    validUntil: "2099-12-31",
    priceIncludesTax: false,
    rounding: "line",
    lines: [line("ai17-l1", "10"), line("ai17-l2", "5")],
  });
}

beforeAll(async () => {
  const started = performance.now();
  filename = join(harness.directory, "quote-interpret.sqlite");
  await migrateFile(filename);
  const store = createMasterDataStore({ filename });
  try {
    await new MasterDataService(store).initialize(2026);
  } finally {
    await store.close();
  }
  vi.stubEnv("AI_PROVIDER", "demo");
  address = await (await serveFile(harness.webRoot, servers, filename)).listen();
  host = (await generateSamples(options("quote-generate", "zh", "red"), address, filename))["FA-2"];
  await saveQuote();
  phase("database", started);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

/** From the quote list: Tab to the quote's number and Enter; returns the detail section. */
async function openQuote(page: Page, language: Language) {
  await page.goto(`${address}/#/trade-quotes?company=${host}`);
  await tabTo(page, button(page, QUOTE));
  await page.keyboard.press("Enter");
  const name = quoteLabel(language, "tquo.detail", { quoteId: QUOTE });
  return page.getByRole("region", { name, exact: true });
}

/** The "valid until" date and gross total as the detail shows them. */
async function shownFigures(detail: Locator, language: Language) {
  const validUntil = await detail
    .locator(".tord-facts > div")
    .filter({ hasText: quoteLabel(language, "tquo.validUntil") })
    .locator("dd")
    .innerText();
  const gross = await detail.locator(".kpi.emphasis .value").innerText();
  const amount = gross.match(/\d+\.\d{2}/u)?.[0];
  assert.equal(validUntil, "2099-12-31", "the page shows the quote's validity");
  assert.equal(amount, "169.50", `the page's gross total ${gross}`);
  return [validUntil, amount];
}

/** Tab to ✦ and Enter, run the demo by keys and check the answer; Esc closes, focus returns. */
async function interpretQuote(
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
    const detail = await openQuote(page, language);
    const opener = button(detail, opens[language]);
    await guard.unchanged("interpreting the quote", async () => {
      await tabTo(page, opener);
      const figures = await shownFigures(detail, language);
      const [sent] = await Promise.all([
        page.waitForRequest((request) => request.url().endsWith("/api/v1/ai/interpret")),
        (async () => {
          await page.keyboard.press("Enter");
          await tabTo(page, demoSend(interpretPanel(page, language), language));
          await page.keyboard.press("Enter");
        })(),
      ]);
      assert.deepEqual(sent.postDataJSON().scope, { kind: "tradeQuote", quoteId: QUOTE });
      const panel = interpretPanel(page, language);
      await expectAnswer(panel, language, figures, teaching);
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

test("1440 px, zh red, teaching on: ✦ on the quote clears the detail's figures and writes nothing", async () => {
  await runCase(options("quote-interpret-1440", "zh", "red"), async (page) => {
    await teachingOn(page, "zh", "red");
    await interpretQuote(page, {
      language: "zh",
      teaching: true,
      whileOpen: async (detail, panel) => {
        await expectClear(detail, panel, "quote detail");
        await expectNoOverflow(page, "quote at 1440 px");
      },
    });
  });
}, 90_000);

test("390 px, en green, teaching off: ✦ on the quote covers the page without overflow", async () => {
  await runCase(options("quote-interpret-390", "en", "green"), async (page) => {
    await page.setViewportSize({ width: 390, height: 1000 });
    await interpretQuote(page, {
      language: "en",
      teaching: false,
      whileOpen: async (detail, panel) => {
        await expectOverlay(page, panel, 390);
        await expectNoOverflow(page, "quote at 390 px");
        const width = await detail.evaluate((element) => element.scrollWidth - element.clientWidth);
        assert.ok(width <= 0, `the detail scrolls sideways by ${width} px`);
      },
    });
  });
}, 90_000);
