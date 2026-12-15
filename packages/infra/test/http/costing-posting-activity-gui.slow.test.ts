// GL-COST-03 (D1060 AC10, AC11): an activity costing posting by keyboard alone in real Chrome over a
// real ledger with the demo AI. From the sidebar: new → activity costing, a pool chosen then cleared by
// MA-7's sample, Tab from each activity's quantities to its own pool, one activity row added and removed
// with its pool, work in process and three pools → preview; ✦ opens and closes;
// post → the ABCCOST journal from the detail → its ✦; back to the run → reversal → "reversed" → the run's ✦ (AI-22).
// zh/red with teaching on, en/green with it off. GL-COST-04 (D1083): the preview's general ledger
// check keeps whole words at 390 px.
// FLAKY-08 (D1235): waits after a server write anchor on its response, not on expect.poll's 1 s default.
import assert from "node:assert/strict";
import { join } from "node:path";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import type { Page } from "playwright";
import { costingText } from "../../../web/src/costing-posting/costing-labels.ts";
import { activityCostingText } from "../../../web/src/management/activity-costing-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectClear } from "../support/ai-interpret-layout.ts";
import { button, type Phase, runCase, type Theme } from "../support/business-events-gui.ts";
import { activityAccounts } from "../support/costing-posting-activity.ts";
import { expectGlCheckReadable } from "../support/costing-gl-check-gui.ts";
import { interpretByKeys, openCostingPostings, pickRadio } from "../support/costing-posting-gui.ts";
import { seedCostingTemplate } from "../support/costing-posting-ledger.ts";
import { interpretRun, postRun, reversedQuote } from "../support/costing-run-gui.ts";
import { expectTheme, teachingOn } from "../support/textbook-walkthrough.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";
import { activate, choose, tabTo, type } from "../support/trade-gui/keyboard.ts";
import { isFocused } from "../support/textbook-walkthrough-keys.ts";

const phase: Phase = (name, started) => guiPhase("costing-posting-activity", name, started);
const log = diagnostics("costing-posting-activity");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
const SOURCE_REF = "ABC-2026-11";
const journalOpener = { zh: "✦ AI 解读", en: "✦ AI interpret" } as const;
const journalQuote = {
  zh: "这是作业成本法成本过账生成的成本结转凭证。",
  en: "It is a cost transfer journal from an activity-based costing posting.",
} as const;
let address = "";

type Case = { company: string; language: Language; theme: Theme; teaching: boolean };

beforeAll(async () => {
  const started = performance.now();
  const filename = join(harness.directory, "costing-posting-activity.sqlite");
  await seedCostingTemplate(filename);
  vi.stubEnv("AI_PROVIDER", "demo");
  address = await (await serveFile(harness.webRoot, servers, filename)).listen();
  phase("database", started);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

const pool = (page: Page, row: number) => page.locator(`#costing-account-pool-${row}`);

/** Readability (D1060): each activity's last quantity → Tab → its own cost pool account. */
async function expectPoolBesideActivity(page: Page, rows: number, products: number) {
  for (let row = 1; row <= rows; row++) {
    await tabTo(page, page.locator(`#activity-costing-activity-${row}-usage-${products}`));
    await page.keyboard.press("Tab");
    assert.ok(await isFocused(pool(page, row)), `pool ${row} follows activity ${row}'s quantities`);
  }
}

/**
 * §1: activity costing; a pool chosen for the blank activity is cleared by MA-7's sample, which
 * replaces every activity; a fourth activity added and removed; then the accounts.
 */
async function fillAndPreview(page: Page, flow: Case) {
  const t = costingText(flow.language);
  const named = activityCostingText(flow.language);
  await openCostingPostings(page, flow.language);
  await activate(page, page.getByRole("link", { name: t("costing.new"), exact: true }));
  await pickRadio(page, "costing-sourceType", "activityCosting");
  await type(page, page.locator("#costing-sourceRef"), SOURCE_REF);
  await choose(page, pool(page, 1), activityAccounts.pools[0]);
  await activate(page, button(page, named("activityCosting.sample")));
  await expect.poll(() => pool(page, 3).count()).toBe(1);
  for (const row of [1, 2, 3]) expect(await pool(page, row).inputValue()).toBe("");
  await expectPoolBesideActivity(page, 3, 2);
  await activate(page, button(page, named("activityCosting.addActivity")));
  await expect.poll(() => pool(page, 4).count()).toBe(1);
  const fourth = named("activityCosting.activityN", { row: 4 });
  await activate(page, button(page, named("activityCosting.remove", { row: fourth })));
  await expect.poll(() => pool(page, 4).count()).toBe(0);
  await choose(
    page,
    page.locator("#costing-account-workInProcess"),
    activityAccounts.workInProcess,
  );
  for (const [index, code] of activityAccounts.pools.entries())
    await choose(page, pool(page, index + 1), code);
  await activate(page, button(page, t("costing.preview")));
  const lines = page.getByRole("table", { name: t("costing.lines"), exact: true });
  await lines.locator("tbody tr").nth(3).waitFor();
  expect(await lines.locator("tbody tr").count()).toBe(4);
  const origin = t("costing.line.origin");
  expect(await lines.getByRole("columnheader", { name: origin }).count()).toBe(
    flow.teaching ? 1 : 0,
  );
  const summary = page.locator("section.costing-preview table.costing-summary");
  expect(await summary.locator("caption").textContent()).toBe(t("costing.activitySummary"));
  expect(await page.locator(".costing-rounding").count()).toBe(flow.teaching ? 1 : 0);
  await expectGlCheckReadable(page, `activity ${flow.language}`);
  await interpretByKeys(page, button(page, `✦ ${t("costing.explain")}`), flow, {
    scope: "costingPosting",
    quotes: ["100000.00"],
    beside: (panel) => expectClear(lines, panel, "costingPosting activity lines"),
  });
}

/** [Post], the ABCCOST journal from the run's detail and its ✦, then back to the run. */
async function postAndReadJournal(page: Page, flow: Case) {
  const t = costingText(flow.language);
  await postRun(page, button(page, t("costing.post")), `costing-posting-activity-${flow.language}`);
  const journals = page.locator("section[aria-labelledby='costing-journals']");
  await activate(page, journals.getByRole("link").first());
  const detail = page.locator("section.jv-detail");
  await interpretByKeys(page, button(detail, journalOpener[flow.language]), flow, {
    scope: "journalEntry",
    quotes: [journalQuote[flow.language]],
  });
  await openCostingPostings(page, flow.language);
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
  "company $company, $language/$theme, teaching $teaching: activity costing by keys",
  async (flow) => {
    const { language, theme } = flow;
    const options = { launching: harness.launching, phase, log, language, theme };
    await runCase({ ...options, name: `costing-posting-activity-${language}` }, async (page) => {
      if (flow.teaching) await teachingOn(page, language, theme);
      await page.clock.setFixedTime(new Date("2026-11-30T12:00:00"));
      await page.goto(`${address}/#/?company=${flow.company}`);
      await expectTheme(page, theme);
      await fillAndPreview(page, flow);
      await postAndReadJournal(page, flow);
      await reverse(page, flow);
      await interpretRun(page, flow, ["100000.00", reversedQuote[language]]);
    });
  },
  60_000,
);
