// FAMA-66 (D1261) FA-34, the subsequent-events step of the financial-accounting walk (zh, red), by
// keyboard alone: "打开 FA-34" in the companies list fills the sample and leaves no `sample` in the
// address; the effect table shows 200,000.00, 50,000.00, 150,000.00, 15,000.00 and 135,000.00.
// ✦ opened by Enter quotes 200,000.00 and 150,000.00 and says 调整事项; Esc returns focus to ✦.
// The settlement 600,000 (case a) shows D −200,000.00 and says the loss decreases; E “否” (case c)
// shows five 0.00 rows and says non-adjusting; clearing P0 (n1) leaves no result and blocks ✦. At
// 390 px, w1 in Chinese (red), w2 in English (green) and w4 in Chinese (green) show the widest
// figures whole, scroll inside the table only, nothing overflows and no number is broken across
// lines; ✦ opened there covers the page (D947). w1's ✦ at YIELD_FROM leaves the table clear of
// the panel, once. Nothing is written.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import {
  fa34Contrasts,
  fa34SubsequentEvents,
  type SubsequentEventsContrast,
  type SubsequentEventsSampleInputs,
} from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { subsequentEventsEn as en } from "../../../web/src/subsequent-events/subsequent-events-labels-en.ts";
import { subsequentEventsZh as zh } from "../../../web/src/subsequent-events/subsequent-events-labels.ts";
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

const { expected } = fa34SubsequentEvents;
const texts = { zh, en } as const;
const table = (page: Page) => page.locator(".sev-table");
const yuanCells = (page: Page) => table(page).locator("tbody td.num").allTextContents();
const claims = (page: Page) => page.locator(".sev-claim").allTextContents();
const field = (page: Page, name: keyof SubsequentEventsSampleInputs) =>
  page.locator(`#sev-${name}`);

/** The five yuan figures D, T, N, R, U of an expectation, top to bottom. */
const yuanOf = ({ expected: e }: Pick<SubsequentEventsContrast, "expected">) => [
  e.lossAdjustment,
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
  await expectFrameClear(frame, panel, { name: "FA-34 effect", cells: ".num" });
  await expectNoOverflow(page, "FA-34");
};

/** Fills the five fields in Tab order: E is a select, the others are text. */
async function fill(page: Page, input: SubsequentEventsSampleInputs) {
  for (const [name, value] of Object.entries(input) as [keyof typeof input, string][])
    if (name === "conditionExisted") await field(page, name).selectOption(value);
    else await field(page, name).fill(value);
}

/** Steps 4–6: case a, then case c, then n1's empty P0: the decrease, non-adjusting, no result. */
async function expectDecreaseNonAdjustingThenEmpty(page: Page) {
  await field(page, "settlement").fill("600000");
  await expectColumn(page, "FA-34 a", yuanOf(fa34Contrasts.lossDecrease));
  await expectClaim(page, "FA-34 a", "报告年度损失调减 200,000.00");
  await field(page, "settlement").fill(fa34SubsequentEvents.inputs.settlement);
  await field(page, "conditionExisted").selectOption("no");
  await expectColumn(page, "FA-34 c", yuanOf(fa34Contrasts.nonAdjusting));
  await expectClaim(page, "FA-34 c", "属于非调整事项");
  await field(page, "recognisedProvision").fill("");
  const opener = button(page, zh["sev.explain"]);
  assert.equal(await table(page).count(), 0, "FA-34 n1: no result");
  assert.equal(await opener.getAttribute("aria-disabled"), "true", "FA-34 n1: ✦ blocked");
}

const NARROW = 390;
/** D1261 窄屏: each widest case once, in its own language and theme. */
const matrix = [
  { name: "w1", language: "zh", theme: "red" },
  { name: "w2", language: "en", theme: "green" },
  { name: "w4", language: "zh", theme: "green" },
] as const satisfies readonly {
  name: keyof typeof fa34Contrasts;
  language: Language;
  theme: Theme;
}[];

/** The case's widest figures, shown whole on one line, the table scrolling inside its frame. */
async function expectWidest(page: Page, contrast: SubsequentEventsContrast, at: string) {
  await expectColumn(page, at, yuanOf(contrast));
  await expectTableContained(page, table(page), at);
  const layout = await brokenWords(page, ".sev-table");
  assert.equal(layout.tables, 1, `${at}: the effect table`);
  assert.deepEqual(layout.broken, [], `${at}: numbers kept on one line`);
}

/** ✦ by keyboard at 390 px covers the page (D947); with `wide`, at YIELD_FROM the table clears. */
async function expectPanel(page: Page, writes: WriteGuard, language: Language, wide: boolean) {
  const name = `FA-34 ${language} with ✦`;
  const opener = button(page, texts[language]["sev.explain"]);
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

/** Switches the shell's language and theme with its own selects, then reloads FA-34. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = texts[language];
  await visible(page.getByRole("heading", { name: t["sev.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await page.getByRole("button", { name: t["sev.sample"], exact: true }).click();
  await expectColumn(page, `FA-34 ${language}`, yuanOf(fa34SubsequentEvents));
}

/** At 390 px, the matrix: whole figures, no break or overflow, ✦ over; then zh and red again. */
async function expectNarrow(page: Page, writes: WriteGuard) {
  const viewport = page.viewportSize();
  try {
    for (const { name, language, theme } of matrix) {
      const at = `FA-34 ${name} ${language}`;
      await dress(page, language, theme);
      await page.setViewportSize({ width: NARROW, height: 844 });
      await fill(page, fa34Contrasts[name].inputs);
      await expectWidest(page, fa34Contrasts[name], at);
      await expectNoOverflow(page, `${at} at 390 px`);
      await expectPanel(page, writes, language, name === "w1");
      if (viewport) await page.setViewportSize(viewport);
    }
  } finally {
    if (viewport) await page.setViewportSize(viewport);
    await dress(page, "zh", "red");
  }
}

/** FA-34 from the list of `host`: the sample, ✦, cases a and c, n1, then the 390 px matrix. */
export async function walkFa34(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  await openFromList(page, { address, host }, "FA-34", `#/subsequent-events?company=${host}`);
  await expectColumn(page, "FA-34", yuanOf(fa34SubsequentEvents));
  await interpretStatements(
    page,
    guard,
    "FA-34",
    [money(expected.lossAdjustment), money(expected.netProfitReduction), "调整事项"],
    zh["sev.explain"],
  );
  await expectDecreaseNonAdjustingThenEmpty(page);
  await expectNarrow(page, guard);
}
