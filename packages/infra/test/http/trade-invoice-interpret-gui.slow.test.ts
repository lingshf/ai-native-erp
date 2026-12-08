// AI-21 AC10 (D1038): "✦ AI 解读这张发票" in real Chrome over a demo-AI server, by keyboard only.
// The test posts one AR invoice in the generated FA-2 company (10 and 5 NOTEBOOK at 10.00, 13 %
// VAT: 169.50 gross) and settles 100.00 of it, leaving 69.50 open. The student opens it from the
// invoice list and Tabs to ✦; the demo answer quotes the due date and the remaining amount read off
// the page (D1010 ④), the detail's figures end left of the open panel at 1440 px (PANEL-01),
// nothing overflows at 390 px, Esc returns the focus to ✦ with the dialog still open, and nothing
// is written.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { afterAll, beforeAll, test, vi } from "vitest";
import type { Locator, Page } from "playwright";
import { MasterDataService } from "@erp/core/application";
import { fa2Merchandising } from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { type Language, label } from "../../../web/src/ui/index.ts";
import { detailLabel } from "../../../web/src/ui/trade-invoice-detail-labels.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { expectClear, expectNoOverflow, expectOverlay } from "../support/ai-interpret-layout.ts";
import { button, type Phase, runCase, type Theme } from "../support/business-events-gui.ts";
import { type Call, httpCall, migrateFile } from "../support/textbook-http.ts";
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
import { invoice, line } from "../support/trade-ledger.ts";

const phase: Phase = (name, started) => guiPhase("invoice-interpret", name, started);
const log = diagnostics("invoice-interpret");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
const opens = { zh: "✦ AI 解读这张发票", en: "✦ Interpret this invoice" } as const;
const NUMBER = "INV-AI21";
// The detail marks no `.num` cells: its figures are the facts' values and the lines' cells.
const figureCells = ".tinv-facts dd, .tinv-detail-lines td";
let address = "";
let filename = "";
let host = "";
let documentId = "";

const options = (name: string, language: Language, theme: Theme) =>
  ({ launching: harness.launching, phase, log, name, language, theme }) as const;

const goods = (lineId: string, quantity: string) =>
  line({
    lineId,
    product: fa2Merchandising.product.code,
    taxCode: fa2Merchandising.taxCode.code,
    quantity,
  });

/** Previews then confirms `command` on the `path` endpoint pair. */
async function post(call: Call, path: string, command: object) {
  const { fingerprint } = await call("POST", `${path}/preview`, command);
  const envelope = { command, fingerprint, idempotencyKey: randomUUID(), confirmation: "POST" };
  return call("POST", path, envelope);
}

/** Posts the 169.50 AR invoice for FA-2's customer and settles 100.00 of it through the API. */
async function postPartlyPaidInvoice() {
  const call = httpCall(address);
  const party = fa2Merchandising.parties.find((each) => each.side === "AR")?.code;
  const command = invoice({
    company: host,
    side: "AR",
    party,
    externalInvoice: NUMBER,
    lines: [goods("ai21-l1", "10"), goods("ai21-l2", "5")],
  });
  await post(call, "/api/v1/trade/invoices", command);
  documentId = command.documentId;
  const detail = await call("GET", `/api/v1/trade/invoices/${documentId}?company=${host}`);
  await post(call, "/api/v1/trade/settlements", {
    company: host,
    accountingDate: "2026-01-25",
    documentDate: "2026-01-25",
    taxDate: "2026-01-25",
    paymentId: randomUUID(),
    side: "AR",
    party,
    currency: "CNY",
    items: [
      {
        itemId: documentId,
        revision: detail.openItem.revision,
        gross: 10_000,
        takeDiscount: false,
      },
    ],
  });
}

beforeAll(async () => {
  const started = performance.now();
  filename = join(harness.directory, "invoice-interpret.sqlite");
  await migrateFile(filename);
  const store = createMasterDataStore({ filename });
  try {
    await new MasterDataService(store).initialize(2026);
  } finally {
    await store.close();
  }
  vi.stubEnv("AI_PROVIDER", "demo");
  address = await (await serveFile(harness.webRoot, servers, filename)).listen();
  host = (await generateSamples(options("invoice-generate", "zh", "red"), address, filename))[
    "FA-2"
  ];
  await postPartlyPaidInvoice();
  phase("database", started);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

/** From the invoice list: Tab to the invoice's open button and Enter; returns the dialog. */
async function openInvoice(page: Page, language: Language) {
  await page.goto(`${address}/#/trade-invoices?company=${host}`);
  await tabTo(page, button(page, `${detailLabel(language, "tinv.detail.open")} ${NUMBER}`));
  await page.keyboard.press("Enter");
  const name = `${detailLabel(language, "tinv.detail.title")} · ${NUMBER}`;
  return page.getByRole("dialog", { name, exact: true });
}

/** The due date and the remaining amount as the detail shows them. */
async function shownFigures(detail: Locator, language: Language) {
  const fact = (term: string) =>
    detail.locator("dt").getByText(term, { exact: true }).locator("xpath=following-sibling::dd[1]");
  const dueDate = await fact(label(language, "tinv.dueDate")).innerText();
  const remaining = (await fact(detailLabel(language, "tinv.detail.remaining")).innerText()).match(
    /[\d,]+\.\d{2}/u,
  )?.[0];
  assert.match(dueDate, /^2026-\d{2}-\d{2}$/u, "the page shows the due date");
  assert.equal(remaining, "69.50", "the page shows what is left after the 100.00 payment");
  return [dueDate, remaining];
}

/** Tab to ✦ and Enter, run the demo by keys and check the answer; Esc closes, focus returns. */
async function interpretInvoice(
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
    const detail = await openInvoice(page, language);
    const opener = button(detail, opens[language]);
    await guard.unchanged("interpreting the invoice", async () => {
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
      assert.deepEqual(sent.postDataJSON().scope, { kind: "tradeInvoice", documentId });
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

test("1440 px, zh red, teaching on: ✦ on the invoice clears the detail's figures and writes nothing", async () => {
  await runCase(options("invoice-interpret-1440", "zh", "red"), async (page) => {
    await teachingOn(page, "zh", "red");
    await interpretInvoice(page, {
      language: "zh",
      teaching: true,
      whileOpen: async (detail, panel) => {
        await expectClear(detail, panel, "invoice detail", figureCells);
        await expectNoOverflow(page, "invoice at 1440 px");
      },
    });
  });
}, 90_000);

test("390 px, en green, teaching off: ✦ on the invoice covers the page without overflow", async () => {
  await runCase(options("invoice-interpret-390", "en", "green"), async (page) => {
    await page.setViewportSize({ width: 390, height: 1000 });
    await interpretInvoice(page, {
      language: "en",
      teaching: false,
      whileOpen: async (detail, panel) => {
        await expectOverlay(page, panel, 390);
        await expectNoOverflow(page, "invoice at 390 px");
        const width = await detail.evaluate((element) => element.scrollWidth - element.clientWidth);
        assert.ok(width <= 0, `the detail scrolls sideways by ${width} px`);
      },
    });
  });
}, 90_000);
