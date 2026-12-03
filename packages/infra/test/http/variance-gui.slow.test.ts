// FAMA-07 (D863, AC8–AC10): the standard cost variance page in real Chrome over a real demo-AI
// server. MA-2 shows four variances in words; the entry is filled into Journals unsaved with no write
// (all-table hash and data_version on a separately held connection unchanged) until Save, which the
// probes see; confirmed, the trial balance carries the textbook amounts. "✦ AI 解读" answers with
// the variance template. Every control is reached by Tab and triggered by Enter.
import { join } from "node:path";
import assert from "node:assert/strict";
import { afterAll, beforeAll, onTestFinished, test, vi } from "vitest";
import type { Locator, Page } from "playwright";
import { ma2StandardCost as sample } from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { varianceEn, varianceZh } from "../../../web/src/management/variance-labels.ts";
import { filledText } from "../support/ai-command-gui.ts";
import {
  button,
  clickAndAwaitPost,
  type Phase,
  runCase,
  visible,
} from "../support/business-events-gui.ts";
import { snapshotCompanyDb, watchCommits } from "../support/company-db-snapshot.ts";
import {
  type Call,
  expectOneAiDraftedSince,
  httpCall,
  journalLabels,
  migrateFile,
} from "../support/textbook-http.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";
import {
  createVarianceCompany,
  expectMa2Trial,
  varianceAccounts,
  varianceDate,
} from "../support/variance-company.ts";

const COMPANY = "MA2";
const phase: Phase = (name, started) => guiPhase("variance", name, started);
const log = diagnostics("variance");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
const words = { zh: varianceZh, en: varianceEn };
const phrases = {
  zh: [
    "材料价格差异 −1,050.00（有利）",
    "材料数量差异 1,500.00（不利）",
    "人工工资率差异 520.00（不利）",
    "人工效率差异 800.00（不利）",
  ],
  en: [
    "materials price variance −1,050.00 (favourable)",
    "materials quantity variance 1,500.00 (unfavourable)",
    "labour rate variance 520.00 (unfavourable)",
    "labour efficiency variance 800.00 (unfavourable)",
  ],
} as const;
let address = "";
let call: Call;
let filename = "";

beforeAll(async () => {
  const started = performance.now();
  vi.stubEnv("AI_PROVIDER", "demo");
  filename = join(harness.directory, "variance.sqlite");
  await migrateFile(filename);
  address = await (await serveFile(harness.webRoot, servers, filename)).listen();
  call = httpCall(address);
  await createVarianceCompany(call, COMPANY);
  phase("database", started);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

type Language = keyof typeof words;
const options = (name: string, language: Language) =>
  ({ launching: harness.launching, phase, log, name, language, theme: "red" }) as const;

/** Presses Tab until `target` has focus (AC10: reachable by keyboard), then Enter. */
async function tabAndEnter(page: Page, target: Locator) {
  for (let step = 0; step < 80; step++) {
    if (await target.evaluate((element) => element === document.activeElement)) {
      await page.keyboard.press("Enter");
      return;
    }
    await page.keyboard.press("Tab");
  }
  assert.fail("not reachable by Tab");
}

/** Opens the page on the entry date and loads MA-2 with the keyboard; four variances in words. */
async function loadMa2(page: Page, language: Language) {
  const t = words[language];
  await page.goto(`${address}/#/management/variance?company=${COMPANY}`);
  await page.getByLabel(t["variance.date"], { exact: true }).fill(varianceDate);
  await tabAndEnter(page, button(page, t["variance.sample"]));
  const table = page.getByRole("table", { name: t["variance.result"] });
  await visible(table);
  const rows = await table.getByRole("row").allTextContents();
  const verdict = (kind: "favourable" | "unfavourable") => t[`variance.verdict.${kind}`];
  assert.deepEqual(rows.slice(1), [
    `${t["variance.materialsPrice"]}−1,050.00${verdict("favourable")}`,
    `${t["variance.materialsQuantity"]}1,500.00${verdict("unfavourable")}`,
    `${t["variance.labourRate"]}520.00${verdict("unfavourable")}`,
    `${t["variance.labourEfficiency"]}800.00${verdict("unfavourable")}`,
  ]);
}

/** "✦ AI 解读" by keyboard: the variance scope with the calculated inputs and the demo template. */
async function interpret(page: Page, language: Language) {
  const text = interpretLabels[language];
  await tabAndEnter(page, page.locator(".ai-interpret-open"));
  const panel = page.getByRole("complementary", { name: text.title, exact: true });
  await visible(panel.getByText(text.scopes.variance.summary));
  const [sent] = await Promise.all([
    page.waitForRequest((request) => request.url().endsWith("/api/v1/ai/interpret")),
    button(panel, `✦ ${text.demoSend}`).click(),
  ]);
  assert.deepEqual(sent.postDataJSON().scope, { kind: "variance", inputs: sample.inputs });
  const answer = panel.getByRole("article");
  await visible(answer.getByText(text.boundary));
  return (await answer.textContent()) ?? "";
}

test("AC8/AC9: MA-2 fills an unsaved journal, no write until Save, posts; AI interprets (zh)", async () => {
  await runCase(options("variance-ma2", "zh"), async (page, t) => {
    const commits = watchCommits(filename);
    onTestFinished(commits.close);
    const state = () => ({ hash: snapshotCompanyDb(filename).hash, commits: commits.version() });
    await loadMa2(page, "zh");
    const baseline = state();
    for (const [role, code] of Object.entries(varianceAccounts)) {
      await page.locator(`#variance-account-${role}`).fill(code);
      await page.locator(`#variance-account-${role}-option-${code}`).click();
    }
    await tabAndEnter(page, button(page, varianceZh["variance.fill"]));
    await visible(page.getByText(filledText));
    assert.match(page.url(), /#\/journals\?company=MA2/u);
    assert.equal(
      await page.getByLabel(t("journal.date"), { exact: true }).inputValue(),
      varianceDate,
    );
    assert.deepEqual(state(), baseline, "filling the candidate must not write");
    const labels = await journalLabels(call, COMPANY);
    await button(page, t("journal.save")).click();
    await visible(page.getByRole("status").filter({ hasText: t("journal.saved") }));
    const saved = state();
    assert.ok(saved.hash !== baseline.hash && saved.commits !== baseline.commits, "Save writes");
    await button(page, t("journal.preview")).click();
    const dialog = page.getByRole("dialog", { name: t("journal.previewTitle") });
    await visible(dialog);
    await clickAndAwaitPost(
      button(dialog, t("journal.confirm")),
      /^\/api\/v1\/journals\/confirm$/u,
    );
    await expectMa2Trial(call, COMPANY);
    await expectOneAiDraftedSince(call, COMPANY, labels);

    await loadMa2(page, "zh");
    const answer = await interpret(page, "zh");
    for (const phrase of phrases.zh) assert.ok(answer.includes(phrase), phrase);
    assert.ok(!answer.includes("管理会计原理"), "teaching off: no principles");
  });
}, 60_000);

test("AC9/AC10: English words, teaching on adds the principles", async () => {
  await runCase(options("variance-en", "en"), async (page) => {
    await page.addInitScript(() => {
      const key = "erp.workspace.preferences.v1";
      const preferences = JSON.parse(localStorage.getItem(key) ?? "{}");
      localStorage.setItem(key, JSON.stringify({ ...preferences, teaching: true }));
    });
    await loadMa2(page, "en");
    await visible(page.getByText(varianceEn["variance.teaching"]));
    const answer = await interpret(page, "en");
    for (const phrase of phrases.en) assert.ok(answer.includes(phrase), phrase);
    assert.ok(answer.includes("Management accounting principles"), "teaching on: principles");
  });
}, 60_000);
