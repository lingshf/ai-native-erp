// FAMA-64 (D1256) FA-33, the held-for-sale step of the financial-accounting walk (zh, red), by
// keyboard alone: "打开 FA-33" in the companies list fills the sample and leaves no `sample` in the
// address; the measurement shows the book value 550,000.00, the write-down 50,000.00, the carrying
// amount after classification 500,000.00, the closing net 525,000.00 and the reversal 25,000.00.
// ✦ opened by Enter quotes 50,000.00 and 25,000.00 and says 转回; Esc returns focus to ✦. The
// closing fair value 600,000 (case a) reverses 50,000.00 and leaves 35,000.00 unrecognised; the
// prior impairment 600,000.01 (rb) leaves only the rule's text and blocks ✦; clearing C (n1) leaves
// no result and blocks ✦. At 390 px, in Chinese (red) and in English (green), w1, w2 and w3 (the
// widest figures) show them whole, scroll inside the table only, nothing overflows and no number
// is broken across lines; ✦ opened there covers the page (D947). w1's ✦ at YIELD_FROM leaves the
// table clear of the panel, once. Nothing is written.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import {
  fa33Contrasts,
  fa33HeldForSale,
  type HeldForSaleContrast,
  type HeldForSaleSampleInputs,
} from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { heldForSaleEn as en } from "../../../web/src/held-for-sale/held-for-sale-labels-en.ts";
import { heldForSaleZh as zh } from "../../../web/src/held-for-sale/held-for-sale-labels.ts";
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

const { expected } = fa33HeldForSale;
const texts = { zh, en } as const;
const table = (page: Page) => page.locator(".hfs-table");
const yuanCells = (page: Page) => table(page).locator("tbody td.num").allTextContents();
const rows = (page: Page) => table(page).locator("tbody tr");

/** The yuan cell of the measurement row headed `row`. */
const cellOf = (page: Page, row: string) =>
  rows(page)
    .filter({ has: page.getByRole("rowheader", { name: row, exact: true }) })
    .locator("td.num");

/** Every amount of `amounts` is a yuan cell of the measurement table. */
async function expectShown(page: Page, at: string, amounts: readonly string[]) {
  await visible(table(page));
  const shown = await yuanCells(page);
  for (const amount of amounts) assert.ok(shown.includes(money(amount)), `${at}: ${amount}`);
}

/** The yuan figures the task's step 2 checks, the reversal on its own row. */
async function expectSample(page: Page) {
  const { bookValue, classificationImpairment, carryingAmountAfterClassification } = expected;
  const amounts = [bookValue, classificationImpairment, carryingAmountAfterClassification];
  await expectShown(page, "FA-33", [...amounts, expected.closingNet]);
  const reversal = await cellOf(page, zh["hfs.row.reversal"]).textContent();
  assert.equal(reversal, money(expected.reversal), "FA-33: the reversal row");
}

/** With the panel open, the table ends at the panel (rule 28). */
const keepsTableClear = (page: Page) => async (panel: Locator) => {
  const frame = page.locator(".grid-wrap").filter({ has: table(page) });
  await expectFrameClear(frame, panel, { name: "FA-33 measurement", cells: ".num" });
  await expectNoOverflow(page, "FA-33");
};

/** Fills the seven fields in Tab order. */
async function fill(page: Page, input: HeldForSaleSampleInputs) {
  for (const [field, value] of Object.entries(input))
    await page.locator(`#hfs-${field}`).fill(value);
}

/** Case a, then rb, then n1's empty C: the capped reversal, only the rule, then no result. */
async function expectCappedRuleThenEmpty(page: Page) {
  await page.locator("#hfs-closingFairValue").fill("600000");
  const capped = fa33Contrasts.capped.expected;
  await visible(table(page));
  const reversal = await cellOf(page, zh["hfs.row.reversal"]).textContent();
  assert.equal(reversal, money(capped.reversal), "FA-33 a: the reversal");
  const unrecognised = await cellOf(page, zh["hfs.row.unrecognisedIncrease"]).textContent();
  assert.equal(unrecognised, money(capped.unrecognisedIncrease), "FA-33 a: unrecognised");
  await page.locator("#hfs-closingFairValue").fill(fa33HeldForSale.inputs.closingFairValue);
  const opener = button(page, zh["hfs.explain"]);
  await page.locator("#hfs-priorImpairment").fill("600000.01");
  await visible(page.locator(".hfs-rules").getByText(zh["hfs.rule.book_value_negative"]));
  assert.equal(await table(page).count(), 0, "FA-33 rb: no result");
  assert.equal(await opener.getAttribute("aria-disabled"), "true", "FA-33 rb: ✦ blocked");
  await page.locator("#hfs-priorImpairment").fill(fa33HeldForSale.inputs.priorImpairment);
  await visible(table(page));
  await page.locator("#hfs-cost").fill("");
  assert.equal(await table(page).count(), 0, "FA-33 n1: no result");
  assert.equal(await opener.getAttribute("aria-disabled"), "true", "FA-33 n1: ✦ blocked");
}

const NARROW = 390;
const widest = {
  w1: fa33Contrasts.widestReversal,
  w2: fa33Contrasts.widestImpairment,
  w3: fa33Contrasts.widestUnrecognised,
} as const;

/** The yuan column top to bottom: all ten figures of the case. */
const yuanOf = ({ expected: e }: HeldForSaleContrast) => [
  e.bookValue,
  e.classificationNet,
  e.classificationImpairment,
  e.carryingAmountAfterClassification,
  e.closingNet,
  e.closingImpairment,
  e.reversal,
  e.unrecognisedIncrease,
  e.closingCarryingAmount,
  e.impairmentAllowance,
];

/** The case's widest figures, shown whole on one line, the table scrolling inside its frame. */
async function expectWidest(page: Page, name: keyof typeof widest, at: string) {
  await expectShown(page, at, yuanOf(widest[name]));
  await expectTableContained(page, table(page), at);
  const layout = await brokenWords(page, ".hfs-table");
  assert.equal(layout.tables, 1, `${at}: the measurement table`);
  assert.deepEqual(layout.broken, [], `${at}: numbers kept on one line`);
}

/** ✦ by keyboard at 390 px covers the page (D947); with `wide`, at YIELD_FROM the table clears. */
async function expectPanel(page: Page, writes: WriteGuard, language: Language, wide: boolean) {
  const name = `FA-33 ${language} with ✦`;
  const opener = button(page, texts[language]["hfs.explain"]);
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

/** At 390 px in the page's language, w1–w3: whole figures, no break or overflow, ✦ over. */
async function expectNarrow(page: Page, writes: WriteGuard, language: Language) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: NARROW, height: 844 });
  try {
    for (const name of ["w1", "w2", "w3"] as const) {
      const at = `FA-33 ${name} ${language}`;
      await fill(page, widest[name].inputs);
      await expectWidest(page, name, at);
      await expectNoOverflow(page, `${at} at 390 px`);
      await expectPanel(page, writes, language, name === "w1" && language === "zh");
    }
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language and theme with its own selects, then reloads FA-33. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = texts[language];
  await visible(page.getByRole("heading", { name: t["hfs.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await page.getByRole("button", { name: t["hfs.sample"], exact: true }).click();
  await visible(table(page));
  await expectShown(page, `FA-33 ${language}`, [expected.bookValue, expected.reversal]);
}

/** FA-33 from the list of `host`: the sample, ✦, case a, rb, n1, then 390 px in zh and en. */
export async function walkFa33(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  await openFromList(page, { address, host }, "FA-33", `#/held-for-sale?company=${host}`);
  await expectSample(page);
  await interpretStatements(
    page,
    guard,
    "FA-33",
    [money(expected.classificationImpairment), money(expected.reversal), "转回"],
    zh["hfs.explain"],
  );
  await expectCappedRuleThenEmpty(page);
  await expectNarrow(page, guard, "zh");
  await dress(page, "en", "green");
  try {
    await expectNarrow(page, guard, "en");
  } finally {
    await dress(page, "zh", "red");
  }
}
