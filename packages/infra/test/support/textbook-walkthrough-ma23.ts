// FAMA-56 (D1195 AC 8, 9) MA-23, the cost of capital step of the management-accounting walk (en,
// green), by keyboard alone: "Open MA-23" in the companies list opens by Tab and Enter, fills the
// sample and leaves no `sample` in the address; the estimates table shows 10.20%, 11.00%, 7.92%
// and 8.40%, the summary 4.50%, 40.00% and the tax shield 0.60. ✦ opened by Enter quotes 7.92,
// 8.40 and 4.50 without covering the table (rule 28); Esc returns focus to ✦. At 390 px, in
// English (green) and in Chinese (red), cases j and j2 (the widest figures) scroll inside the
// table only, nothing overflows and no number is broken across lines. Nothing is written.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import {
  type CostOfCapitalSampleInputs,
  ma23Contrasts,
  ma23CostOfCapital,
} from "@erp/core/textbook";
import { costOfCapitalEn as en } from "../../../web/src/cost-of-capital/cost-of-capital-labels-en.ts";
import { costOfCapitalZh as zh } from "../../../web/src/cost-of-capital/cost-of-capital-labels.ts";
import { companyEn } from "../../../web/src/ui/company-labels.ts";
import { expectFrameClear, expectNoOverflow, expectTableContained } from "./ai-interpret-layout.ts";
import { type Theme, visible } from "./business-events-gui.ts";
import { activate, interpretStatements } from "./textbook-walkthrough-keys.ts";
import { brokenWords } from "./textbook-walkthrough-layout.ts";
import { expectTheme, money, type WriteGuard } from "./textbook-walkthrough.ts";

const { expected } = ma23CostOfCapital;
const table = (page: Page) => page.locator(".coc-table");
const percent = (value: string) => `${money(value)}%`;

/** The estimates table's rows and the summary's figures, as shown. */
async function expectSample(page: Page) {
  const rows = table(page).locator("tbody tr");
  await visible(rows.first());
  const cells = await rows.evaluateAll((all) =>
    all.map((row) => [...row.querySelectorAll("td")].map((cell) => cell.textContent)),
  );
  assert.deepEqual(cells, [
    [percent(expected.equityCapm), percent(expected.waccCapm)],
    [percent(expected.equityDdm), percent(expected.waccDdm)],
  ]);
  const summary = await page.locator(".coc-summary dd").allTextContents();
  const { afterTaxDebt, debtWeight, equityWeight, taxShield } = expected;
  assert.deepEqual(summary, [...[afterTaxDebt, debtWeight, equityWeight].map(percent), taxShield]);
}

/** With the panel open, the estimates table ends at the panel (rule 28). */
const keepsTableClear = (page: Page) => async (panel: Locator) => {
  const frame = page.locator(".grid-wrap").filter({ has: table(page) });
  await expectFrameClear(frame, panel, { name: "MA-23 estimates", cells: ".num" });
  await expectNoOverflow(page, "MA-23");
};

async function fill(page: Page, input: CostOfCapitalSampleInputs) {
  for (const [field, value] of Object.entries(input))
    await page.locator(`#coc-${field}`).fill(value);
}

/** The summary figures whose text spans more than one line. */
const brokenSummary = (page: Page) =>
  page.locator(".coc-summary dd").evaluateAll((figures) =>
    figures
      .filter((figure) => {
        const range = document.createRange();
        range.selectNodeContents(figure);
        return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size > 1;
      })
      .map((figure) => figure.textContent),
  );

/** At 390 px in the page's language, cases j and j2: no break, no overflow. */
async function expectNarrow(page: Page, language: string) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 });
  try {
    for (const [name, { inputs }] of Object.entries({
      j: ma23Contrasts.widest,
      j2: ma23Contrasts.widestDebt,
    })) {
      const at = `MA-23 ${name} ${language}`;
      await fill(page, inputs);
      await visible(table(page));
      await expectTableContained(page, table(page), at);
      const layout = await brokenWords(page, ".coc-table");
      assert.equal(layout.tables, 1, `${at}: the estimates table`);
      assert.deepEqual(layout.broken, [], `${at}: numbers kept on one line`);
      assert.deepEqual(await brokenSummary(page), [], `${at}: summary kept on one line`);
      await expectNoOverflow(page, `${at} at 390 px`);
    }
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language and theme with its own selects, then reloads MA-23. */
async function dress(page: Page, language: "zh" | "en", theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = { zh, en }[language];
  await visible(page.getByRole("heading", { name: t["coc.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await page.getByRole("button", { name: t["coc.sample"], exact: true }).click();
  await expectSample(page);
}

/** Opens MA-23 from the sample list at `list` by Tab and Enter, ✦ by keyboard, then 390 px. */
export async function walkMa23(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  const link = page.getByRole("link", { name: `${companyEn["co.open"]} MA-23`, exact: true });
  await activate(page, link);
  await page.waitForURL((url) => url.hash.startsWith("#/management/cost-of-capital"));
  await expectSample(page);
  assert.ok(!page.url().includes("sample="), "MA-23: the address keeps no sample");
  const quotes = [expected.waccCapm, expected.waccDdm, expected.afterTaxDebt];
  const clear = keepsTableClear(page);
  await interpretStatements(page, writes, "MA-23", quotes, en["coc.explain"], clear, "en");
  await expectNarrow(page, "en");
  await dress(page, "zh", "red");
  try {
    await expectNarrow(page, "zh");
  } finally {
    await dress(page, "en", "green");
  }
}
