// FAMA-67 (D1263) FA-35, the error-correction step of the financial-accounting walk (zh, red), by
// keyboard alone: "打开 FA-35" in the companies list fills the sample and leaves no `sample` in the
// address; the effect table shows 500,000.00, 125,000.00, 375,000.00, 37,500.00 and 337,500.00.
// ✦ opened by Enter quotes 500,000.00 and 375,000.00 and says 追溯重述; Esc returns focus to ✦.
// The recorded expense 800,000 (case a) shows D −300,000.00 and says the prior profit was
// understated; materiality “否” (now case c2) keeps D −300,000.00, shows R and U as 0.00 and
// corrects in the current period; clearing B (n1) leaves no result and blocks ✦. At 390 px, w1 in
// Chinese (red), w2 in English (green) and w4 in Chinese (green) show the widest figures whole,
// scroll inside the table only, nothing overflows and no number is broken across lines; ✦ opened
// there covers the page (D947). w1's ✦ at YIELD_FROM leaves the table clear of the panel, once.
// Nothing is written.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import {
  fa35Contrasts,
  fa35ErrorCorrection,
  type ErrorCorrectionContrast,
  type ErrorCorrectionSampleInputs,
} from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { errorCorrectionEn as en } from "../../../web/src/error-correction/error-correction-labels-en.ts";
import { errorCorrectionZh as zh } from "../../../web/src/error-correction/error-correction-labels.ts";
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

const { expected } = fa35ErrorCorrection;
const texts = { zh, en } as const;
const table = (page: Page) => page.locator(".erc-table");
const yuanCells = (page: Page) => table(page).locator("tbody td.num").allTextContents();
const claims = (page: Page) => page.locator(".erc-claim").allTextContents();
const field = (page: Page, name: keyof ErrorCorrectionSampleInputs) => page.locator(`#erc-${name}`);

/** The five yuan figures D, T, N, R, U of an expectation, top to bottom. */
const yuanOf = ({ expected: e }: Pick<ErrorCorrectionContrast, "expected">) => [
  e.expenseAdjustment,
  e.taxExpenseReduction,
  e.netProfitReduction,
  e.surplusReserveReduction,
  e.retainedEarningsReduction,
];

/** The yuan column is exactly `amounts`, in order. */
async function expectColumn(page: Page, at: string, amounts: readonly string[]) {
  await visible(table(page));
  assert.deepEqual(await yuanCells(page), amounts.map(money), at);
}

/** One claim sentence contains `phrase`. */
async function expectClaim(page: Page, at: string, phrase: string) {
  const sentences = await claims(page);
  assert.ok(
    sentences.some((sentence) => sentence.includes(phrase)),
    `${at}: ${phrase} in ${sentences}`,
  );
}

/** With the panel open, the table ends at the panel (rule 28). */
const keepsTableClear = (page: Page) => async (panel: Locator) => {
  const frame = page.locator(".grid-wrap").filter({ has: table(page) });
  await expectFrameClear(frame, panel, { name: "FA-35 effect", cells: ".num" });
  await expectNoOverflow(page, "FA-35");
};

/** Fills the five fields in Tab order: the materiality is a select, the others are text. */
async function fill(page: Page, input: ErrorCorrectionSampleInputs) {
  for (const [name, value] of Object.entries(input) as [keyof typeof input, string][])
    if (name === "material") await field(page, name).selectOption(value);
    else await field(page, name).fill(value);
}

/** Steps 4–6: case a, then c2 by materiality “否”, then n1's empty B: no result, ✦ blocked. */
async function expectUnderstatedCurrentThenEmpty(page: Page) {
  await field(page, "recordedExpense").fill("800000");
  await expectColumn(page, "FA-35 a", yuanOf(fa35Contrasts.profitUnderstated));
  await expectClaim(page, "FA-35 a", "前期利润少计 300,000.00");
  await field(page, "material").selectOption("no");
  await expectColumn(page, "FA-35 c2", yuanOf(fa35Contrasts.immaterialUnderstated));
  await expectClaim(page, "FA-35 c2", "直接计入本期损益");
  await field(page, "recordedExpense").fill("");
  const opener = button(page, zh["erc.explain"]);
  assert.equal(await table(page).count(), 0, "FA-35 n1: no result");
  assert.equal(await opener.getAttribute("aria-disabled"), "true", "FA-35 n1: ✦ blocked");
}

const NARROW = 390;
/** D1263 窄屏: each widest case once, in its own language and theme. */
const matrix = [
  { name: "w1", language: "zh", theme: "red" },
  { name: "w2", language: "en", theme: "green" },
  { name: "w4", language: "zh", theme: "green" },
] as const satisfies readonly {
  name: keyof typeof fa35Contrasts;
  language: Language;
  theme: Theme;
}[];

/** The case's widest figures, shown whole on one line, the table scrolling inside its frame. */
async function expectWidest(page: Page, contrast: ErrorCorrectionContrast, at: string) {
  await expectColumn(page, at, yuanOf(contrast));
  await expectTableContained(page, table(page), at);
  const layout = await brokenWords(page, ".erc-table");
  assert.equal(layout.tables, 1, `${at}: the effect table`);
  assert.deepEqual(layout.broken, [], `${at}: numbers kept on one line`);
}

/** ✦ by keyboard at 390 px covers the page (D947); with `wide`, at YIELD_FROM the table clears. */
async function expectPanel(page: Page, writes: WriteGuard, language: Language, wide: boolean) {
  const name = `FA-35 ${language} with ✦`;
  const opener = button(page, texts[language]["erc.explain"]);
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

/** Switches the shell's language and theme with its own selects, then reloads FA-35. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = texts[language];
  await visible(page.getByRole("heading", { name: t["erc.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await page.getByRole("button", { name: t["erc.sample"], exact: true }).click();
  await expectColumn(page, `FA-35 ${language}`, yuanOf(fa35ErrorCorrection));
}

/** At 390 px, the matrix: whole figures, no break or overflow, ✦ over; then zh and red again. */
async function expectNarrow(page: Page, writes: WriteGuard) {
  const viewport = page.viewportSize();
  try {
    for (const { name, language, theme } of matrix) {
      const at = `FA-35 ${name} ${language}`;
      await dress(page, language, theme);
      await page.setViewportSize({ width: NARROW, height: 844 });
      await fill(page, fa35Contrasts[name].inputs);
      await expectWidest(page, fa35Contrasts[name], at);
      await expectNoOverflow(page, `${at} at 390 px`);
      await expectPanel(page, writes, language, name === "w1");
      if (viewport) await page.setViewportSize(viewport);
    }
  } finally {
    if (viewport) await page.setViewportSize(viewport);
    await dress(page, "zh", "red");
  }
}

/** FA-35 from the list of `host`: the sample, ✦, cases a and c2, n1, then the 390 px matrix. */
export async function walkFa35(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  await openFromList(page, { address, host }, "FA-35", `#/error-correction?company=${host}`);
  await expectColumn(page, "FA-35", yuanOf(fa35ErrorCorrection));
  await interpretStatements(
    page,
    guard,
    "FA-35",
    [money(expected.expenseAdjustment), money(expected.netProfitReduction), "追溯重述"],
    zh["erc.explain"],
  );
  await expectUnderstatedCurrentThenEmpty(page);
  await expectNarrow(page, guard);
}
