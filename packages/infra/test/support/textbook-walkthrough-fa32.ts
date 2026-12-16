// FAMA-63 (D1251) FA-32, the foreign-currency statement translation step of the
// financial-accounting walk (zh, red), by keyboard alone: "打开 FA-32" in the companies list fills
// the sample and leaves no `sample` in the address; the translated balance sheet shows the assets
// 14,200,000.00, the paid-in capital 6,800,000.00, the retained earnings 1,402,500.00, the closing
// translation difference 317,500.00 and this year's 165,000.00. ✦ opened by Enter quotes 165,000.00
// and says 贷记其他综合收益; Esc returns focus to ✦. The closing rate 6.9 (case a) gives
// −75,000.00 and 借记; clearing A (n1) leaves no result and blocks ✦. At 390 px, in Chinese (red)
// and in English (green), w1 and w2 (the widest figures) show them whole, scroll inside the table
// only, nothing overflows and no number is broken across lines; ✦ opened there covers the page
// (D947). w2's ✦ at YIELD_FROM leaves the table clear of the panel, once. Nothing is written.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import {
  type FxStatementTranslationContrast,
  type FxStatementTranslationSampleInputs,
  fa32Contrasts,
  fa32FxStatementTranslation,
} from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { fxStatementTranslationEn as en } from "../../../web/src/fx-statement-translation/fx-statement-translation-labels-en.ts";
import { fxStatementTranslationZh as zh } from "../../../web/src/fx-statement-translation/fx-statement-translation-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import {
  expectFrameClear,
  expectNoOverflow,
  expectOverlay,
  expectTableContained,
  YIELD_FROM,
} from "./ai-interpret-layout.ts";
import { button, type Theme, visible } from "./business-events-gui.ts";
import {
  activate,
  interpretStatements,
  isFocused,
  openFromList,
  tabTo,
} from "./textbook-walkthrough-keys.ts";
import { brokenWords } from "./textbook-walkthrough-layout.ts";
import { expectTheme, interpretPanel, money, type WriteGuard } from "./textbook-walkthrough.ts";

const { expected } = fa32FxStatementTranslation;
const texts = { zh, en } as const;
const table = (page: Page) => page.locator(".fst-table");
const yuanCells = (page: Page) => table(page).locator("tbody td:last-child").allTextContents();

/** Every amount of `amounts` is a yuan cell of the translated balance sheet. */
async function expectShown(page: Page, at: string, amounts: readonly string[]) {
  await visible(table(page));
  const shown = await yuanCells(page);
  for (const amount of amounts) assert.ok(shown.includes(money(amount)), `${at}: ${amount}`);
}

/** The yuan figures the task's step 2 checks, this year's difference on its own line. */
async function expectSample(page: Page) {
  const { assets, paidInCapital, closingRetainedEarnings, closingTranslationDifference } = expected;
  const amounts = [assets, paidInCapital, closingRetainedEarnings, closingTranslationDifference];
  await expectShown(page, "FA-32", amounts);
  await visible(
    page.locator(".fst-claim").getByText(money(expected.translationDifference), { exact: false }),
  );
}

/** With the panel open, the table ends at the panel (rule 28). */
const keepsTableClear = (page: Page) => async (panel: Locator) => {
  const frame = page.locator(".grid-wrap").filter({ has: table(page) });
  await expectFrameClear(frame, panel, { name: "FA-32 statement", cells: ".num" });
  await expectNoOverflow(page, "FA-32");
};

/** Fills the nine fields in Tab order. */
async function fill(page: Page, input: FxStatementTranslationSampleInputs) {
  for (const [field, value] of Object.entries(input))
    await page.locator(`#fst-${field}`).fill(value);
}

/** Case a, then n1's empty A: a debit of 75,000.00, then no result and ✦ blocked. */
async function expectLossThenEmpty(page: Page) {
  await page.locator("#fst-closingRate").fill("6.9");
  const { translationDifference } = fa32Contrasts.lowerClosingRate.expected;
  await visible(
    page.locator(".fst-line").getByText(money(translationDifference), { exact: false }),
  );
  await visible(page.locator(".fst-claim").getByText("借记", { exact: false }));
  await page.locator("#fst-totalAssets").fill("");
  assert.equal(await table(page).count(), 0, "FA-32 n1: no result");
  const opener = button(page, zh["fst.explain"]);
  assert.equal(await opener.getAttribute("aria-disabled"), "true", "FA-32 n1: ✦ blocked");
}

const NARROW = 390;
const widest = { w1: fa32Contrasts.widestGain, w2: fa32Contrasts.widestLoss } as const;

/** The yuan column top to bottom: the case's widest figures. */
const yuanOf = ({ expected: e }: FxStatementTranslationContrast) => [
  e.assets,
  e.liabilities,
  e.paidInCapital,
  e.closingRetainedEarnings,
  e.closingTranslationDifference,
  e.equity,
];

/** The case's widest figures, shown whole on one line, the table scrolling inside its frame. */
async function expectWidest(page: Page, name: keyof typeof widest, at: string) {
  await expectShown(page, at, yuanOf(widest[name]));
  await expectTableContained(page, table(page), at);
  const layout = await brokenWords(page, ".fst-table");
  assert.equal(layout.tables, 1, `${at}: the translated balance sheet`);
  assert.deepEqual(layout.broken, [], `${at}: numbers kept on one line`);
}

/** ✦ by keyboard at 390 px covers the page (D947); with `wide`, at YIELD_FROM the table clears. */
async function expectPanel(page: Page, writes: WriteGuard, language: Language, wide: boolean) {
  const name = `FA-32 ${language} with ✦`;
  const opener = button(page, texts[language]["fst.explain"]);
  await writes.unchanged(name, async () => {
    await activate(page, opener);
    const panel = interpretPanel(page, language);
    await visible(panel);
    await expectOverlay(page, panel, NARROW);
    if (wide) {
      await page.setViewportSize({ width: YIELD_FROM, height: 844 });
      try {
        await keepsTableClear(page)(panel);
      } finally {
        await page.setViewportSize({ width: NARROW, height: 844 });
      }
    }
    await tabTo(page, button(panel, interpretLabels[language].collapse));
    await page.keyboard.press("Escape");
    await panel.waitFor({ state: "detached" });
  });
  assert.ok(await isFocused(opener), `${name}: focus returns to ✦`);
}

/** At 390 px in the page's language, w1 and w2: whole figures, no break or overflow, ✦ over. */
async function expectNarrow(page: Page, writes: WriteGuard, language: Language) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: NARROW, height: 844 });
  try {
    for (const name of ["w1", "w2"] as const) {
      const at = `FA-32 ${name} ${language}`;
      await fill(page, widest[name].inputs);
      await expectWidest(page, name, at);
      await expectNoOverflow(page, `${at} at 390 px`);
      await expectPanel(page, writes, language, name === "w2" && language === "zh");
    }
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language and theme with its own selects, then reloads FA-32. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = texts[language];
  await visible(page.getByRole("heading", { name: t["fst.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await page.getByRole("button", { name: t["fst.sample"], exact: true }).click();
  await expectSample(page);
}

/** FA-32 from the list of `host`: the sample, ✦, case a, n1, then 390 px in zh and en. */
export async function walkFa32(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  const hash = `#/fx-statement-translation?company=${host}`;
  await openFromList(page, { address, host }, "FA-32", hash);
  await expectSample(page);
  await interpretStatements(
    page,
    guard,
    "FA-32",
    [money(expected.translationDifference), "贷记其他综合收益"],
    zh["fst.explain"],
  );
  await expectLossThenEmpty(page);
  await expectNarrow(page, guard, "zh");
  await dress(page, "en", "green");
  try {
    await expectNarrow(page, guard, "en");
  } finally {
    await dress(page, "zh", "red");
  }
}
