// FAMA-58 (D1217 AC 8, 9) FA-29, the share-based payment step of the financial-accounting walk
// (zh, red), by keyboard alone: "打开 FA-29" in the companies list fills the sample and leaves no
// `sample` in the address; the year table shows 100,000.00, 104,800.00, 97,600.00 and the total
// 302,400.00, the entry preview the share premium 378,000.00. ✦ opened by Enter quotes 97,600.00,
// 302,400.00 and 378,000.00 with the tables clear of the panel (rule 28); Esc returns focus to ✦.
// Case a (L₂ 70, P₂ 90, L₃ 95, M 55) gives year 2 −4,000.00, the 冲减 sentence and year 2's
// entry with its sides swapped. At 390 px, in Chinese (red) and in English (green), w1 and w2
// (the widest figures) show them whole, scroll inside the tables only, nothing overflows and no
// number is broken across lines; ✦ opened there covers the page (D947). w1's ✦ at YIELD_FROM
// leaves the tables clear of the panel, once. Nothing is written.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import {
  fa29Contrasts,
  fa29ShareBasedPayment,
  type ShareBasedPaymentSampleInputs,
} from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { shareBasedPaymentEn as en } from "../../../web/src/share-based-payment/share-based-payment-labels-en.ts";
import { shareBasedPaymentZh as zh } from "../../../web/src/share-based-payment/share-based-payment-labels.ts";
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

const { expected } = fa29ShareBasedPayment;
const years = (page: Page) => page.locator(".sbp-table:not(.sbp-entries)");
const entries = (page: Page) => page.locator(".sbp-entries");
const cells = (table: Locator) => table.locator("tbody td").allTextContents();
/** Each year's expense, then the total: the last cell of every row. */
const expenses = (page: Page) => years(page).locator("tbody tr td:last-child").allTextContents();

/** The sample's expenses, its total and the premium in the exercise entry, as shown. */
async function expectSample(page: Page) {
  await visible(years(page).locator("tbody tr").first());
  const shown = expected.years.map(({ expense }) => money(expense));
  assert.deepEqual(await expenses(page), [...shown, money(expected.totalExpense)]);
  assert.ok(
    (await cells(entries(page))).includes(money(expected.exercise?.premium ?? "")),
    "FA-29: the share premium in the exercise entry",
  );
}

/** With the panel open, both tables end at the panel (rule 28). */
const keepsTablesClear = (page: Page) => async (panel: Locator) => {
  for (const [name, table] of [
    ["FA-29 years", years(page)],
    ["FA-29 entries", entries(page)],
  ] as const) {
    const frame = page.locator(".grid-wrap").filter({ has: table });
    await expectFrameClear(frame, panel, { name, cells: ".num" });
  }
  await expectNoOverflow(page, "FA-29");
};

/** Fills the inputs; n first, so that the year rows exist. */
async function fill(page: Page, input: ShareBasedPaymentSampleInputs) {
  const { left, expected: estimates, ...single } = input;
  await page.locator("#sbp-vestingYears").fill(single.vestingYears);
  for (const [field, value] of Object.entries(single))
    await page.locator(`#sbp-${field}`).fill(value);
  for (const [at, value] of left.entries()) await page.locator(`#sbp-left-${at}`).fill(value);
  for (const [at, value] of estimates.entries())
    await page.locator(`#sbp-expected-${at}`).fill(value);
}

/** Case a: year 2 reverses, the 冲减 sentence shows and year 2's entry debits the reserve. */
async function expectReversal(page: Page) {
  await fill(page, fa29Contrasts.leaversRise.inputs);
  const second = years(page).locator("tbody tr").nth(1).locator("td").last();
  assert.equal(await second.textContent(), money("-4000.00"));
  await visible(page.locator(".sbp-emphasis").getByText("冲减管理费用", { exact: false }));
  const rows = await entries(page).locator("tbody tr").allTextContents();
  const year2 = rows.find((row) => row.startsWith(zh["sbp.yearLabel"].replace("{k}", "2")));
  assert.ok(year2?.includes(zh["sbp.account.reserve"]), "FA-29 a: year 2 debits the reserve");
}

const NARROW = 390;
const widest = { w1: fa29Contrasts.widestPositive, w2: fa29Contrasts.widestNegative } as const;

/** The case's widest figures, shown whole on one line, both tables scrolling inside their frames. */
async function expectWidest(page: Page, name: keyof typeof widest, at: string) {
  if (name === "w1") {
    const shown = await cells(entries(page));
    assert.ok(shown.includes(money(widest.w1.expected.exercise?.premium ?? "")), `${at}: premium`);
    const shares = Number(widest.w1.expected.exercise?.shares ?? "").toLocaleString("en-US");
    await visible(entries(page).getByText(shares, { exact: false }).first());
  } else {
    await visible(years(page).locator("tbody tr").nth(4));
    const negative = widest.w2.expected.years.find(({ expense }) => expense.startsWith("-"));
    assert.ok((await expenses(page)).includes(money(negative?.expense ?? "")), `${at}: negative`);
  }
  for (const table of [years(page), entries(page)]) await expectTableContained(page, table, at);
  const layout = await brokenWords(page, ".sbp-table");
  assert.equal(layout.tables, 2, `${at}: the year and entry tables`);
  assert.deepEqual(layout.broken, [], `${at}: numbers kept on one line`);
}

/** ✦ by keyboard at 390 px covers the page (D947); with `wide`, at YIELD_FROM the tables clear. */
async function expectPanel(page: Page, writes: WriteGuard, language: Language, wide: boolean) {
  const name = `FA-29 ${language} with ✦`;
  const opener = button(page, { zh, en }[language]["sbp.explain"]);
  await writes.unchanged(name, async () => {
    await activate(page, opener);
    const panel = interpretPanel(page, language);
    await visible(panel);
    await expectOverlay(page, panel, NARROW);
    if (wide) {
      await page.setViewportSize({ width: YIELD_FROM, height: 844 });
      try {
        await keepsTablesClear(page)(panel);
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
      const at = `FA-29 ${name} ${language}`;
      await fill(page, widest[name].inputs);
      await expectWidest(page, name, at);
      await expectNoOverflow(page, `${at} at 390 px`);
      await expectPanel(page, writes, language, name === "w1" && language === "zh");
    }
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language and theme with its own selects, then reloads FA-29. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = { zh, en }[language];
  await visible(page.getByRole("heading", { name: t["sbp.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await page.getByRole("button", { name: t["sbp.sample"], exact: true }).click();
  await expectSample(page);
}

/** FA-29 from the list of `host`: the sample, ✦, case a, then 390 px in zh and en. */
export async function walkFa29(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  await openFromList(page, { address, host }, "FA-29", `#/share-based-payment?company=${host}`);
  await expectSample(page);
  const quotes = [
    expected.years.at(-1)?.expense ?? "",
    expected.totalExpense,
    expected.exercise?.premium ?? "",
  ].map(money);
  await interpretStatements(
    page,
    guard,
    "FA-29",
    quotes,
    zh["sbp.explain"],
    keepsTablesClear(page),
  );
  await expectReversal(page);
  await expectNarrow(page, guard, "zh");
  await dress(page, "en", "green");
  try {
    await expectNarrow(page, guard, "en");
  } finally {
    await dress(page, "zh", "red");
  }
}
