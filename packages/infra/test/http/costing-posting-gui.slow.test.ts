// GL-COST-01 (D1049 AC10, AC11): a cost posting by keyboard alone in real Chrome over a real
// ledger with the demo AI. From the sidebar: new → batch, MA-15's sample and six accounts →
// preview; ✦ opens and closes; post → the journal from the detail → its ✦; back to the run →
// reversal preview → confirm → "reversed" → the run's ✦ (AI-22 AC8), again at 390 px. zh/red with
// teaching on, en/green with it off.
// FLAKY-08 (D1235): waits after a server write anchor on its response, not on expect.poll's 1 s default.
import assert from "node:assert/strict";
import { join } from "node:path";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import type { Locator, Page } from "playwright";
import { costingRoles } from "@erp/core/contracts/costing-posting";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { costingText } from "../../../web/src/costing-posting/costing-labels.ts";
import { jobCostingText } from "../../../web/src/management/job-costing-labels.ts";
import { label, type Language } from "../../../web/src/ui/index.ts";
import { expectClear, expectFrameClear, expectNoOverflow } from "../support/ai-interpret-layout.ts";
import { button, type Phase, runCase, type Theme } from "../support/business-events-gui.ts";
import { costingAccounts, seedCostingTemplate } from "../support/costing-posting-ledger.ts";
import { expectGlCheckReadable } from "../support/costing-gl-check-gui.ts";
import { interpretRun, postRun, reversedQuote } from "../support/costing-run-gui.ts";
import {
  demoSend,
  expectAnswer,
  expectTheme,
  interpretPanel,
  teachingOn,
} from "../support/textbook-walkthrough.ts";
import { isFocused } from "../support/textbook-walkthrough-keys.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";
import { activate, choose, tabTo, type } from "../support/trade-gui/keyboard.ts";

const phase: Phase = (name, started) => guiPhase("costing-posting", name, started);
const log = diagnostics("costing-posting");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
const SOURCE_REF = "JC-2026-11";
const journalOpener = { zh: "✦ AI 解读", en: "✦ AI interpret" } as const;
const journalQuote = {
  zh: "这是成本过账生成的成本结转凭证。",
  en: "It is a cost transfer journal from a job costing posting.",
} as const;
let address = "";

type Case = { company: string; language: Language; theme: Theme; teaching: boolean };

beforeAll(async () => {
  const started = performance.now();
  const filename = join(harness.directory, "costing-posting.sqlite");
  await seedCostingTemplate(filename);
  vi.stubEnv("AI_PROVIDER", "demo");
  address = await (await serveFile(harness.webRoot, servers, filename)).listen();
  phase("database", started);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

/** Tab to the opener, Enter, run the demo by keys and check the answer; Esc closes the panel. */
async function interpret(
  page: Page,
  opener: Locator,
  { language, teaching }: Case,
  expected: {
    scope: string;
    quotes: readonly string[];
    beside?: (panel: Locator) => Promise<void>;
  },
) {
  await tabTo(page, opener);
  const [sent] = await Promise.all([
    page.waitForRequest((request) => request.url().endsWith("/api/v1/ai/interpret")),
    (async () => {
      await page.keyboard.press("Enter");
      await activate(page, demoSend(interpretPanel(page, language), language));
    })(),
  ]);
  assert.equal(sent.postDataJSON().scope.kind, expected.scope);
  const panel = interpretPanel(page, language);
  await expectAnswer(panel, language, expected.quotes, teaching);
  await expected.beside?.(panel);
  await expectNoOverflow(page, expected.scope);
  await tabTo(page, button(panel, interpretLabels[language].collapse));
  await page.keyboard.press("Escape");
  await panel.waitFor({ state: "detached" });
  assert.ok(await isFocused(opener), "focus returns to ✦");
}

/** The sidebar's cost postings link, Tabbed to and pressed. */
async function openFromSidebar(page: Page, language: Language) {
  const nav = page.getByRole("navigation", { name: label(language, "shell.navigation") });
  await activate(page, nav.getByRole("link", { name: label(language, "shell.costingPostings") }));
}

/** §1 blocks 1–3 filled by keys, then [Preview]; teaching decides the origins and note (AC11). */
async function fillAndPreview(page: Page, flow: Case) {
  const t = costingText(flow.language);
  await openFromSidebar(page, flow.language);
  await activate(page, page.getByRole("link", { name: t("costing.new"), exact: true }));
  await type(page, page.locator("#costing-sourceRef"), SOURCE_REF);
  expect(await page.locator("#costing-accountingDate").inputValue()).toBe("2026-11-30");
  const sample = jobCostingText(flow.language)("jobCosting.sample");
  await activate(page, button(page, sample));
  for (const role of costingRoles)
    await choose(page, page.locator(`#costing-account-${role}`), costingAccounts[role]);
  await activate(page, button(page, t("costing.preview")));
  const lines = page.getByRole("table", { name: t("costing.lines"), exact: true });
  await lines.locator("tbody tr").nth(5).waitFor();
  expect(await lines.locator("tbody tr").count()).toBe(6);
  const notes = flow.teaching ? 1 : 0;
  expect(await lines.locator(".costing-difference").count()).toBe(notes);
  const origin = t("costing.line.origin");
  expect(await lines.getByRole("columnheader", { name: origin }).count()).toBe(notes);
  // GL-COST-05 (D1087) AC6b: both check tables, three transfer rows, readable at 390 px.
  const transfers = page.getByRole("table", { name: t("costing.glCheck.transfers"), exact: true });
  expect(await transfers.locator("tbody tr").count()).toBe(3);
  await expectGlCheckReadable(page, `job ${flow.language}`);
  await interpret(page, button(page, `✦ ${t("costing.explain")}`), flow, {
    scope: "costingPosting",
    quotes: ["2000.00", "102000.00"],
    // PANEL-01: the journal lines and, scrolled to their end, the cost sheets clear the open panel.
    beside: async (panel) => {
      await expectClear(lines, panel, "costingPosting lines");
      const sheets = page.locator("section.costing-preview .job-costing-figures");
      await expectFrameClear(sheets, panel, { name: "costingPosting cost sheets" });
    },
  });
}

/** [Post], the posting journal from the run's detail and its ✦, then back to the run. */
async function postAndReadJournal(page: Page, flow: Case) {
  const t = costingText(flow.language);
  await postRun(page, button(page, t("costing.post")), `costing-posting-${flow.language}`);
  const journals = page.locator("section[aria-labelledby='costing-journals']");
  await activate(page, journals.getByRole("link").first());
  const detail = page.locator("section.jv-detail");
  await interpret(page, button(detail, journalOpener[flow.language]), flow, {
    scope: "journalEntry",
    quotes: [journalQuote[flow.language]],
  });
  await openFromSidebar(page, flow.language);
  await activate(page, page.getByRole("link", { name: SOURCE_REF, exact: true }));
}

/** [Reverse] → reversal preview → [Confirm reversal]; the run then reads "reversed". */
async function reverse(page: Page, { language }: Case) {
  const t = costingText(language);
  await activate(page, button(page, t("costing.reverse")));
  const dialog = page.getByRole("dialog");
  await activate(page, button(dialog, t("costing.preview")));
  await dialog.locator("tbody tr").nth(5).waitFor();
  expect(await dialog.locator("tbody tr").count()).toBe(6);
  await activate(page, button(dialog, t("costing.reversal.confirm")));
  await dialog.waitFor({ state: "detached" });
  expect(await dialog.count()).toBe(0);
  const run = page.locator("section[aria-labelledby='costing-run']");
  const reversed = t("costing.status.reversed");
  await run.getByText(reversed).first().waitFor();
  expect(await run.textContent()).toContain(reversed);
  expect(await button(page, t("costing.reverse")).count()).toBe(0);
}

const cases: readonly Case[] = [
  { company: "A", language: "zh", theme: "red", teaching: true },
  { company: "B", language: "en", theme: "green", teaching: false },
];

test.each(cases)(
  "company $company, $language/$theme, teaching $teaching: post, read and reverse by keys",
  async (flow) => {
    const { language, theme } = flow;
    const options = { launching: harness.launching, phase, log, language, theme };
    await runCase({ ...options, name: `costing-posting-${language}` }, async (page) => {
      if (flow.teaching) await teachingOn(page, language, theme);
      await page.clock.setFixedTime(new Date("2026-11-30T12:00:00"));
      await page.goto(`${address}/#/?company=${flow.company}`);
      await expectTheme(page, theme);
      await fillAndPreview(page, flow);
      await postAndReadJournal(page, flow);
      await reverse(page, flow);
      const quotes = ["2000.00", "102000.00", reversedQuote[language]];
      await interpretRun(page, flow, quotes);
      await page.setViewportSize({ width: 390, height: 1000 });
      await interpretRun(page, flow, quotes);
    });
  },
  60_000,
);
