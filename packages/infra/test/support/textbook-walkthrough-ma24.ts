// FAMA-57 (D1213 AC 8, 9) MA-24, the economic value added step of the management-accounting walk
// (en, green), by keyboard alone: "Open MA-24" in the companies list opens by Tab and Enter, fills
// the sample and leaves no `sample` in the address; the table shows 4,500,000.00, 12,500,000.00,
// 90,000,000.00, 4,950,000.00, 7,550,000.00 and 13.89%. ✦ opened by Enter quotes 7,550,000.00,
// 12,500,000.00 and 4,950,000.00 without covering the table (rule 28); Esc returns focus to ✦.
// In Chinese (red), W → 15.00 gives −1,000,000.00 and "有会计利润但没有创造价值". At 390 px, in
// English (green) and in Chinese (red), cases j and j2 (the widest figures) scroll inside the
// table only, nothing overflows and no number is broken across lines; j2's words for the hidden
// ROIC may wrap. Nothing is written.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import {
  type EconomicValueAddedSampleInputs,
  ma24Contrasts,
  ma24EconomicValueAdded,
} from "@erp/core/textbook";
import { economicValueAddedEn as en } from "../../../web/src/economic-value-added/economic-value-added-labels-en.ts";
import { economicValueAddedZh as zh } from "../../../web/src/economic-value-added/economic-value-added-labels.ts";
import { companyEn } from "../../../web/src/ui/company-labels.ts";
import { expectFrameClear, expectNoOverflow, expectTableContained } from "./ai-interpret-layout.ts";
import { type Theme, visible } from "./business-events-gui.ts";
import { activate, interpretStatements } from "./textbook-walkthrough-keys.ts";
import { brokenWords } from "./textbook-walkthrough-layout.ts";
import { expectTheme, money, type WriteGuard } from "./textbook-walkthrough.ts";

const { expected } = ma24EconomicValueAdded;
const table = (page: Page) => page.locator(".eva-table");
const amounts = (page: Page) => table(page).locator("tbody td").allTextContents();

/** The table's six figures, as shown. */
async function expectSample(page: Page) {
  await visible(table(page).locator("tbody tr").first());
  const { adjustment, nopat, capital, charge, eva, roic } = expected;
  assert.deepEqual(await amounts(page), [
    ...[adjustment, nopat, capital, charge, eva].map(money),
    `${money(roic ?? "")}%`,
  ]);
}

/** With the panel open, the figures table ends at the panel (rule 28). */
const keepsTableClear = (page: Page) => async (panel: Locator) => {
  const frame = page.locator(".grid-wrap").filter({ has: table(page) });
  await expectFrameClear(frame, panel, { name: "MA-24 figures", cells: ".num" });
  await expectNoOverflow(page, "MA-24");
};

async function fill(page: Page, input: EconomicValueAddedSampleInputs) {
  for (const [field, value] of Object.entries(input))
    await page.locator(`#eva-${field}`).fill(value);
}

/** At 390 px in the page's language, cases j and j2: no break, no overflow. */
async function expectNarrow(page: Page, language: "zh" | "en") {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 });
  try {
    for (const [name, { inputs }] of Object.entries({
      j: ma24Contrasts.widestNegative,
      j2: ma24Contrasts.widestPositive,
    })) {
      const at = `MA-24 ${name} ${language}`;
      await fill(page, inputs);
      await visible(table(page));
      await expectTableContained(page, table(page), at);
      const layout = await brokenWords(page, ".eva-table");
      assert.equal(layout.tables, 1, `${at}: the figures table`);
      assert.deepEqual(layout.broken, [], `${at}: numbers kept on one line`);
      if (name === "j2")
        assert.equal(
          await page.locator(".eva-hidden").textContent(),
          { zh, en }[language]["eva.roicHidden"],
        );
      await expectNoOverflow(page, `${at} at 390 px`);
    }
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language and theme with its own selects, then reloads MA-24. */
async function dress(page: Page, language: "zh" | "en", theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = { zh, en }[language];
  await visible(page.getByRole("heading", { name: t["eva.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await page.getByRole("button", { name: t["eva.sample"], exact: true }).click();
  await expectSample(page);
}

/** W → 15.00: EVA −1,000,000.00 and the profit-without-value sentence (zh). */
async function expectValueDestroyed(page: Page) {
  await page.locator("#eva-costRate").fill("15.00");
  const row = table(page).locator(".eva-total td");
  assert.equal(await row.textContent(), money("-1000000.00"));
  await visible(page.getByText("有会计利润但没有创造价值", { exact: false }));
}

/** Opens MA-24 from the sample list at `list` by Tab and Enter, ✦ by keyboard, then 390 px. */
export async function walkMa24(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  const link = page.getByRole("link", { name: `${companyEn["co.open"]} MA-24`, exact: true });
  await activate(page, link);
  await page.waitForURL((url) => url.hash.startsWith("#/management/economic-value-added"));
  await expectSample(page);
  assert.ok(!page.url().includes("sample="), "MA-24: the address keeps no sample");
  const quotes = [expected.eva, expected.nopat, expected.charge];
  const clear = keepsTableClear(page);
  await interpretStatements(page, writes, "MA-24", quotes, en["eva.explain"], clear, "en");
  await expectNarrow(page, "en");
  await dress(page, "zh", "red");
  try {
    await expectValueDestroyed(page);
    await expectNarrow(page, "zh");
  } finally {
    await dress(page, "en", "green");
  }
}
