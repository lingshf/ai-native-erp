// FAMA-40 (D1091 AC5): units of production on the FA-20 depreciation page in real Chrome at 390 px,
// by keyboard only — zh/red with case 2 (the rounding case) and en/green with case 1 (the
// textbook case). The yearly comparison, the period block and the period's entry are shown, ✦ is
// enabled, no word or amount breaks across lines and nothing scrolls the page sideways. In zh, after
// an answer, back to straight line keeps the panel marked as changed until a re-send is answered (D1094).
import { join } from "node:path";
import assert from "node:assert/strict";
import { afterAll, beforeAll, test, vi } from "vitest";
import type { Page } from "playwright";
import { fa1ServiceCycle as sample } from "@erp/core/textbook";
import { fixedAssetDepreciationZh as zh } from "../../../web/src/fixed-assets/fixed-asset-depreciation-labels.ts";
import { fixedAssetDepreciationEn as en } from "../../../web/src/fixed-assets/fixed-asset-depreciation-labels-en.ts";
import { expectNoOverflow } from "../support/ai-interpret-layout.ts";
import { type Phase, runCase, visible } from "../support/business-events-gui.ts";
import { expectWordsWhole } from "../support/ledger-interpret-gui.ts";
import { demoSend, interpretPanel } from "../support/textbook-walkthrough.ts";
import { createSampleCompany, httpCall, migrateFile } from "../support/textbook-http.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";

const COMPANY = "FA1";
const phase: Phase = (name, started) => guiPhase("fixed-asset-units", name, started);
const log = diagnostics("fixed-asset-units");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
let address = "";

beforeAll(async () => {
  const started = performance.now();
  const filename = join(harness.directory, "fixed-asset-units.sqlite");
  await migrateFile(filename);
  vi.stubEnv("AI_PROVIDER", "demo");
  address = await (await serveFile(harness.webRoot, servers, filename)).listen();
  await createSampleCompany(httpCall(address), COMPANY, sample);
  phase("database", started);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

type Text = typeof zh | typeof en;
interface Case {
  cost: string;
  residualValue: string;
  units: readonly [string, string, string];
  period: string;
  rate: string;
}

/**
 * From the cost field: the three amounts, Tab to the checked method, the arrow to units of
 * production (the fourth radio, from straight line), then the three units.
 */
async function enterByKeyboard(page: Page, t: Text, entered: Case) {
  const type = async (value: string) => {
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.type(value);
  };
  await page.getByLabel(t["depreciation.field.cost"], { exact: true }).focus();
  for (const value of [entered.cost, entered.residualValue, "5"]) {
    await type(value);
    await page.keyboard.press("Tab");
  }
  for (let step = 0; step < 3; step += 1) await page.keyboard.press("ArrowRight");
  const radio = page.getByRole("radio", { name: t["depreciation.method.unitsOfProduction"] });
  assert.equal(await radio.isChecked(), true, "units of production by the arrow keys");
  for (const value of entered.units) {
    await page.keyboard.press("Tab");
    await type(value);
  }
}

async function expectUnits(page: Page, t: Text, entered: Case, name: string) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${address}/#/fixed-asset-depreciation?company=${COMPANY}`);
  await visible(page.getByRole("heading", { name: t["depreciation.title"], exact: true }));
  await enterByKeyboard(page, t, entered);
  const block = page.locator('section[aria-labelledby="depreciation-units"]');
  await visible(block);
  const text = (await block.textContent()) ?? "";
  assert.ok(text.includes(entered.period), `${name}: the period ${entered.period}`);
  assert.ok(text.includes(entered.rate), `${name}: the rate ${entered.rate}`);
  await visible(page.getByRole("table", { name: t["depreciation.comparisonTable"], exact: true }));
  await visible(
    page.getByRole("table", { name: t["depreciation.section.periodEntry"], exact: true }),
  );
  const explain = page.getByRole("button", { name: `✦ ${t["depreciation.explain"]}` });
  assert.equal(await explain.isEnabled(), true, `${name}: ✦ enabled`);
  await expectWordsWhole(page.locator(".depreciation-table, .depreciation-summary"), name);
  await expectNoOverflow(page, name);
}

/**
 * By mouse at 1280 px, where the panel sits beside the page: answer units of production, click
 * straight line, then re-send; the answer is held while focus moves to the cost field, unedited,
 * and its arrival alone clears the notice, focus left where it is (round 3, D1098).
 */
async function backToYearly(page: Page) {
  await page.setViewportSize({ width: 1280, height: 900 });
  const panel = interpretPanel(page, "zh");
  await page.getByRole("button", { name: `✦ ${zh["depreciation.explain"]}` }).click();
  await demoSend(panel, "zh").click();
  await visible(panel.getByRole("article"));
  const straightLine = page.getByRole("radio", { name: zh["depreciation.method.straightLine"] });
  await page.locator("label", { has: straightLine }).click();
  const notice = page.getByRole("status").filter({ hasText: zh["depreciation.resultChanged"] });
  await visible(notice);
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/api/v1/ai/interpret", async (route) => {
    await held;
    await route.continue();
  });
  await demoSend(panel, "zh").click();
  const cost = page.getByLabel(zh["depreciation.field.cost"], { exact: true });
  await cost.focus();
  await visible(notice);
  release();
  await notice.waitFor({ state: "detached", timeout: 10_000 });
  await visible(panel.getByRole("article"));
  assert.equal(await cost.evaluate((node) => node === document.activeElement), true, "focus kept");
}

/**
 * Round 4 (D1099): the units of production request is held, straight line clicked, then the old
 * answer let through: it was cancelled, so it neither shows nor clears the notice; a re-send does.
 */
async function staleDropped(page: Page) {
  await page.setViewportSize({ width: 1280, height: 900 });
  const panel = interpretPanel(page, "en");
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  let through: Promise<unknown> = Promise.resolve();
  await page.route("**/api/v1/ai/interpret", (route) => {
    through = held.then(() => route.continue()).catch(() => {});
    return through;
  });
  await page.getByRole("button", { name: `✦ ${en["depreciation.explain"]}` }).click();
  await demoSend(panel, "en").click();
  await panel.and(page.locator("[aria-busy=true]")).waitFor();
  const straightLine = page.getByRole("radio", { name: en["depreciation.method.straightLine"] });
  await page.locator("label", { has: straightLine }).click();
  const notice = page.getByRole("status").filter({ hasText: en["depreciation.resultChanged"] });
  await visible(notice);
  assert.equal(await panel.getAttribute("aria-busy"), null, "the old request cancelled");
  release();
  await through;
  await page.waitForTimeout(500);
  assert.equal(await panel.getByRole("article").count(), 0, "the old answer dropped");
  await visible(notice);
  await page.unroute("**/api/v1/ai/interpret");
  await demoSend(panel, "en").click();
  await visible(panel.getByRole("article"));
  await notice.waitFor({ state: "detached", timeout: 10_000 });
}

test("zh/red 390: case 2 by keyboard, words whole and no overflow", async () => {
  await runCase(
    { launching: harness.launching, phase, log, name: "units-zh", language: "zh", theme: "red" },
    (page) =>
      expectUnits(
        page,
        zh,
        {
          cost: "100000.00",
          residualValue: "0.00",
          units: ["30000", "10000", "10000"],
          period: "33,333.34",
          rate: "3.3333",
        },
        "FA-20 units zh",
      ).then(() => backToYearly(page)),
  );
}, 60_000);

test("en/green 390: case 1 by keyboard, words whole, no overflow, a stale answer dropped", async () => {
  await runCase(
    { launching: harness.launching, phase, log, name: "units-en", language: "en", theme: "green" },
    (page) =>
      expectUnits(
        page,
        en,
        {
          cost: "300000.00",
          residualValue: "15000.00",
          units: ["500000", "0", "4000"],
          period: "2,280.00",
          rate: "0.5700",
        },
        "FA-20 units en",
      ).then(() => staleDropped(page)),
  );
}, 60_000);
