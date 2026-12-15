// GL-COST-02 (D1057 AC10, AC11): a process costing posting by keyboard alone in real Chrome over a
// real ledger with the demo AI. From the sidebar: new → process costing, MA-8's sample, FIFO and four
// accounts → preview; ✦ opens and closes; post → the journal from the detail → its ✦; back to the
// run → reversal preview → confirm → "reversed" → the run's ✦ with the Demo AI badge (AI-22 AC8).
// zh/red with teaching on, en/green with it off. GL-COST-04 (D1083): the preview's general ledger
// check keeps whole words at 390 px.
// FLAKY-08 (D1235): waits after a server write anchor on its response, not on expect.poll's 1 s default.
import assert from "node:assert/strict";
import { join } from "node:path";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import type { Locator, Page } from "playwright";
import { processCostingRoles } from "@erp/core/contracts/costing-posting";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { costingText } from "../../../web/src/costing-posting/costing-labels.ts";
import { processCostingText } from "../../../web/src/management/process-costing-labels.ts";
import { label, type Language } from "../../../web/src/ui/index.ts";
import { expectClear, expectNoOverflow } from "../support/ai-interpret-layout.ts";
import { button, type Phase, runCase, type Theme } from "../support/business-events-gui.ts";
import { processAccounts, seedCostingTemplate } from "../support/costing-posting-ledger.ts";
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

const phase: Phase = (name, started) => guiPhase("costing-posting-process", name, started);
const log = diagnostics("costing-posting-process");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
const SOURCE_REF = "PC-2026-11";
const journalOpener = { zh: "✦ AI 解读", en: "✦ AI interpret" } as const;
const journalQuote = {
  zh: "这是分步法成本过账生成的成本结转凭证。",
  en: "It is a cost transfer journal from a process costing posting.",
} as const;
let address = "";

type Case = { company: string; language: Language; theme: Theme; teaching: boolean };

beforeAll(async () => {
  const started = performance.now();
  const filename = join(harness.directory, "costing-posting-process.sqlite");
  await seedCostingTemplate(filename);
  vi.stubEnv("AI_PROVIDER", "demo");
  address = await (await serveFile(harness.webRoot, servers, filename)).listen();
  phase("database", started);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

/** Tab into the radio group (its checked radio, else its first), then arrow keys until `value` is checked. */
async function pickRadio(page: Page, name: string, value: string) {
  const group = page.locator(`input[type=radio][name="${name}"]`);
  const target = page.locator(`input[type=radio][name="${name}"][value="${value}"]`);
  const current = page.locator(`input[type=radio][name="${name}"]:checked`);
  await tabTo(page, (await current.count()) ? current : group.first());
  for (let step = 0; step < (await group.count()) && !(await target.isChecked()); step++)
    await page.keyboard.press("ArrowDown");
  assert.ok(await target.isChecked(), `${name} = ${value} by arrow keys`);
}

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

async function openFromSidebar(page: Page, language: Language) {
  const nav = page.getByRole("navigation", { name: label(language, "shell.navigation") });
  await activate(page, nav.getByRole("link", { name: label(language, "shell.costingPostings") }));
}

/** §1: process costing, MA-8's sample, FIFO and four accounts by keys, then [Preview]. */
async function fillAndPreview(page: Page, flow: Case) {
  const t = costingText(flow.language);
  await openFromSidebar(page, flow.language);
  await activate(page, page.getByRole("link", { name: t("costing.new"), exact: true }));
  await pickRadio(page, "costing-sourceType", "processCosting");
  await type(page, page.locator("#costing-sourceRef"), SOURCE_REF);
  await activate(page, button(page, processCostingText(flow.language)("processCosting.sample")));
  await pickRadio(page, "costing-method", "fifo");
  for (const role of processCostingRoles)
    await choose(page, page.locator(`#costing-account-${role}`), processAccounts[role]);
  await activate(page, button(page, t("costing.preview")));
  const lines = page.getByRole("table", { name: t("costing.lines"), exact: true });
  await lines.locator("tbody tr").nth(3).waitFor();
  expect(await lines.locator("tbody tr").count()).toBe(4);
  const origins = flow.teaching ? 1 : 0;
  const origin = t("costing.line.origin");
  expect(await lines.getByRole("columnheader", { name: origin }).count()).toBe(origins);
  const summary = page.locator("section.costing-preview table.costing-summary");
  expect(await summary.locator("caption").textContent()).toBe(
    t("costing.summary", { method: t("costing.method.fifo") }),
  );
  await expectGlCheckReadable(page, `process ${flow.language}`);
  await interpret(page, button(page, `✦ ${t("costing.explain")}`), flow, {
    scope: "costingPosting",
    quotes: ["43680.00", "10800.00"],
    beside: (panel) => expectClear(lines, panel, "costingPosting process lines"),
  });
}

/** [Post], the PROCCOST journal from the run's detail and its ✦, then back to the run. */
async function postAndReadJournal(page: Page, flow: Case) {
  const t = costingText(flow.language);
  await postRun(page, button(page, t("costing.post")), `costing-posting-process-${flow.language}`);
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

/** [Reverse] → four reversal lines → [Confirm reversal]; the run then reads "reversed". */
async function reverse(page: Page, { language }: Case) {
  const t = costingText(language);
  await activate(page, button(page, t("costing.reverse")));
  const dialog = page.getByRole("dialog");
  await activate(page, button(dialog, t("costing.preview")));
  await dialog.locator("tbody tr").nth(3).waitFor();
  expect(await dialog.locator("tbody tr").count()).toBe(4);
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
  "company $company, $language/$theme, teaching $teaching: process costing by keys",
  async (flow) => {
    const { language, theme } = flow;
    const options = { launching: harness.launching, phase, log, language, theme };
    await runCase({ ...options, name: `costing-posting-process-${language}` }, async (page) => {
      if (flow.teaching) await teachingOn(page, language, theme);
      await page.clock.setFixedTime(new Date("2026-11-30T12:00:00"));
      await page.goto(`${address}/#/?company=${flow.company}`);
      await expectTheme(page, theme);
      await fillAndPreview(page, flow);
      await postAndReadJournal(page, flow);
      await reverse(page, flow);
      await interpretRun(page, flow, ["43680.00", "10800.00", reversedQuote[language]]);
    });
  },
  60_000,
);
