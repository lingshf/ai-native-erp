// FAMA-57 (D1213 AC 8, 9) MA-24, the economic value added step of the management-accounting walk
// (en, green), by keyboard alone: "Open MA-24" in the companies list opens by Tab and Enter, fills
// the sample and leaves no `sample` in the address; the table shows 4,500,000.00, 12,500,000.00,
// 90,000,000.00, 4,950,000.00, 7,550,000.00 and 13.89%. ✦ opened by Enter quotes 7,550,000.00,
// 12,500,000.00 and 4,950,000.00 without covering the table (rule 28); Esc returns focus to ✦.
// In Chinese (red), W → 15.00 gives −1,000,000.00 and "有会计利润但没有创造价值". At 390 px, in
// English (green) and in Chinese (red), cases j and j2 (the widest figures) show their figures
// in full, scroll inside the table only, nothing overflows and no number is broken across lines;
// j2's words for the hidden ROIC are laid out and may wrap. j's scrolling table is checked with
// ✦ open (AC 9, rule 28). Nothing is written.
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
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import {
  expectFrameClear,
  expectNoOverflow,
  expectOverlay,
  expectTableContained,
  YIELD_FROM,
} from "./ai-interpret-layout.ts";
import { button, type Theme, visible } from "./business-events-gui.ts";
import { activate, interpretStatements, isFocused, tabTo } from "./textbook-walkthrough-keys.ts";
import { brokenWords } from "./textbook-walkthrough-layout.ts";
import { expectTheme, interpretPanel, money, type WriteGuard } from "./textbook-walkthrough.ts";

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

const NARROW = 390;
const widest = { j: ma24Contrasts.widestNegative, j2: ma24Contrasts.widestPositive } as const;

/** The case's five amounts, then ROIC as a percentage or, for `null`, the words `hidden`. */
async function expectWidestFigures(
  page: Page,
  name: keyof typeof widest,
  hidden: string,
  at: string,
) {
  const { adjustment, nopat, capital, charge, eva, roic } = widest[name].expected;
  assert.deepEqual(
    await amounts(page),
    [
      ...[adjustment, nopat, capital, charge, eva].map(money),
      roic === null ? hidden : `${money(roic)}%`,
    ],
    `${at}: the figures`,
  );
}

/** Every cell is laid out and readable once scrolled to: not clipped, collapsed or cut. */
async function expectCellsShown(page: Page, at: string) {
  for (const cell of await table(page).locator("tbody td").all()) {
    await cell.scrollIntoViewIfNeeded();
    const box = await cell.evaluate((element) => {
      const { clipPath, visibility } = getComputedStyle(element);
      const { left, right, width, height } = element.getBoundingClientRect();
      const { scrollWidth, clientWidth } = element;
      return { clipPath, visibility, left, right, width, height, scrollWidth, clientWidth };
    });
    const facts = `${at}: ${JSON.stringify(box)}`;
    assert.ok(box.clipPath === "none" && box.visibility === "visible", `${facts}: hidden`);
    assert.ok(box.width > 1 && box.height > 1, `${facts}: collapsed`);
    assert.ok(box.scrollWidth <= box.clientWidth + 1, `${facts}: its text is cut`);
    assert.ok(box.left >= 0 && box.right <= NARROW, `${facts}: outside the viewport`);
  }
  await table(page).evaluate((element) => {
    (element.closest(".grid-wrap") as HTMLElement).scrollLeft = 0;
  });
}

/**
 * Case j, whose table scrolls at 390 px, with ✦ opened by keyboard: below YIELD_FROM the
 * panel covers the page and fills the width (D947); at YIELD_FROM, the narrowest width where the
 * panel sits beside the page, the scrolled frame's numbers end at the panel (rule 28).
 */
async function expectPanelOverWidest(page: Page, writes: WriteGuard, language: Language) {
  const name = `MA-24 j ${language} with ✦`;
  const opener = button(page, { zh, en }[language]["eva.explain"]);
  await writes.unchanged(name, async () => {
    await activate(page, opener);
    const panel = interpretPanel(page, language);
    await visible(panel);
    await expectOverlay(page, panel, NARROW);
    await page.setViewportSize({ width: YIELD_FROM, height: 844 });
    try {
      await keepsTableClear(page)(panel);
    } finally {
      await page.setViewportSize({ width: NARROW, height: 844 });
    }
    await tabTo(page, button(panel, interpretLabels[language].collapse));
    await page.keyboard.press("Escape");
    await panel.waitFor({ state: "detached" });
  });
  assert.ok(await isFocused(opener), `${name}: focus returns to ✦`);
}

/** At 390 px in the page's language, cases j and j2: the figures, shown whole, no break or overflow. */
async function expectNarrow(page: Page, writes: WriteGuard, language: Language) {
  const viewport = page.viewportSize();
  const t = { zh, en }[language];
  await page.setViewportSize({ width: NARROW, height: 844 });
  try {
    for (const name of ["j", "j2"] as const) {
      const at = `MA-24 ${name} ${language}`;
      await fill(page, widest[name].inputs);
      await visible(table(page));
      await expectWidestFigures(page, name, t["eva.roicHidden"], at);
      await expectTableContained(page, table(page), at);
      const layout = await brokenWords(page, ".eva-table");
      assert.equal(layout.tables, 1, `${at}: the figures table`);
      assert.deepEqual(layout.broken, [], `${at}: numbers kept on one line`);
      await expectCellsShown(page, at);
      if (name === "j") await expectPanelOverWidest(page, writes, language);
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
  const quotes = [expected.eva, expected.nopat, expected.charge].map(money);
  const clear = keepsTableClear(page);
  await interpretStatements(page, writes, "MA-24", quotes, en["eva.explain"], clear, "en");
  await expectNarrow(page, writes, "en");
  await dress(page, "zh", "red");
  try {
    await expectValueDestroyed(page);
    await expectNarrow(page, writes, "zh");
  } finally {
    await dress(page, "en", "green");
  }
}
