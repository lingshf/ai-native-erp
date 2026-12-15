// FAMA-59 (D1225 AC 8) FA-30, the debt restructuring step of the financial-accounting walk (zh,
// red), by keyboard alone: "打开 FA-30" in the companies list fills the sample and leaves no
// `sample` in the address; the tables show the creditor's cost 870,000.00 and loss 40,000.00 and
// the debtor's gain 300,000.00. ✦ opened by Enter quotes them and names 其他收益—债务重组收益,
// with the tables clear of the panel (rule 28); Esc returns focus to ✦. The arrow keys switch to
// 债务转为权益工具 and case a (N 200,000, P 1.00, S 4.30) gives share capital 200,000.00, premium
// 660,000.00 and the debtor's investment income 140,000.00, credited. At 390 px, in Chinese (red)
// and in English (green), w1 and w2 (the widest figures) show them whole, scroll inside the tables
// only, nothing overflows and no number is broken across lines; ✦ opened there covers the page
// (D947). w1's ✦ at YIELD_FROM leaves the tables clear of the panel, once. Nothing is written.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import {
  type DebtRestructuringSampleInputs,
  fa30Contrasts,
  fa30DebtRestructuring,
} from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { debtRestructuringEn as en } from "../../../web/src/debt-restructuring/debt-restructuring-labels-en.ts";
import { debtRestructuringZh as zh } from "../../../web/src/debt-restructuring/debt-restructuring-labels.ts";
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

const { expected } = fa30DebtRestructuring;
const unsigned = (amount: string) => amount.replace(/^-/u, "");
const tables = (page: Page) => page.locator(".dr-table");
const shown = (page: Page) => tables(page).locator("tbody td.num").allTextContents();

/** `amount` grouped as the page shows it, exactly: w1's figures exceed 2^53 cents. */
const exactMoney = (amount: string) => {
  const [integer = "0", fraction = "00"] = unsigned(amount).split(".");
  const grouped = integer.replace(/\B(?=(\d{3})+$)/gu, ",");
  return `${amount.startsWith("-") ? "\u2212" : ""}${grouped}.${fraction}`;
};

/** Every amount of `amounts` appears in the result's tables. */
async function expectShown(page: Page, at: string, amounts: readonly string[]) {
  await visible(tables(page).first());
  const cells = await shown(page);
  for (const amount of amounts) assert.ok(cells.includes(exactMoney(amount)), `${at}: ${amount}`);
}

/** The sample's cost, loss (shown signed) and the debtor's gain. */
const expectSample = (page: Page) =>
  expectShown(page, "FA-30", [
    expected.creditor.cost,
    expected.creditor.gain,
    expected.debtor.gain,
  ]);

/** The result's four tables, each named by its caption (the walk runs in zh). */
const captions = [
  zh["dr.creditor"],
  zh["dr.debtor"],
  zh["dr.entries.creditor"],
  zh["dr.entries.debtor"],
];

/** With the panel open, every table ends at the panel (rule 28). */
const keepsTablesClear = (page: Page) => async (panel: Locator) => {
  for (const caption of captions) {
    const table = page.getByRole("table", { name: caption, exact: true });
    const frame = page.locator(".grid-wrap").filter({ has: table });
    await expectFrameClear(frame, panel, { name: `FA-30 ${caption}`, cells: ".num" });
  }
  await expectNoOverflow(page, "FA-30");
};

/** Fills the chosen method's inputs; the method itself is chosen by the arrow keys. */
async function fill(page: Page, input: DebtRestructuringSampleInputs) {
  const { method: _, ...fields } = input;
  for (const [field, value] of Object.entries(fields))
    await page.locator(`#dr-${field}`).fill(value);
}

/** Tabs to the checked method and moves with the arrow keys until `method` is checked. */
async function chooseMethod(page: Page, method: "asset" | "equity", language: Language) {
  const t = { zh, en }[language];
  const radio = page.getByRole("radio", { name: t[`dr.method.${method}`], exact: true });
  if (await radio.isChecked()) return;
  await tabTo(page, page.getByRole("radio", { checked: true }));
  await page.keyboard.press(method === "equity" ? "ArrowRight" : "ArrowLeft");
  assert.ok(await radio.isChecked(), `FA-30: ${method} chosen by the arrow keys`);
  assert.ok(await isFocused(radio), "FA-30: focus stays on the chosen method (rule 24)");
}

/** Case a: the shares' capital and premium and the debtor's investment income, credited. */
async function expectEquity(page: Page) {
  const { equity } = fa30Contrasts;
  await chooseMethod(page, "equity", "zh");
  await fill(page, equity.inputs);
  const debtor = equity.expected.debtor;
  assert.ok("premium" in debtor, "FA-30 a: the shares' figures");
  await expectShown(page, "FA-30 a", [debtor.shareCapital, debtor.premium, debtor.gain]);
  await visible(page.locator(".dr-note").getByText("贷记投资收益", { exact: false }).last());
}

const NARROW = 390;
const widest = { w1: fa30Contrasts.widestEquity, w2: fa30Contrasts.widestAsset } as const;

/** The case's widest figures, shown whole on one line, every table scrolling inside its frame. */
async function expectWidest(page: Page, name: keyof typeof widest, at: string) {
  const { creditor, debtor } = widest[name].expected;
  const amounts = [creditor.cost, debtor.gain, ...("premium" in debtor ? [debtor.premium] : [])];
  await expectShown(page, at, amounts);
  for (const at2 of [0, 1, 2, 3]) await expectTableContained(page, tables(page).nth(at2), at);
  const layout = await brokenWords(page, ".dr-table");
  assert.equal(layout.tables, 4, `${at}: two figure tables and two entry tables`);
  assert.deepEqual(layout.broken, [], `${at}: numbers kept on one line`);
}

/** ✦ by keyboard at 390 px covers the page (D947); with `wide`, at YIELD_FROM the tables clear. */
async function expectPanel(page: Page, writes: WriteGuard, language: Language, wide: boolean) {
  const name = `FA-30 ${language} with ✦`;
  const opener = button(page, { zh, en }[language]["dr.explain"]);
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
      const at = `FA-30 ${name} ${language}`;
      await chooseMethod(page, widest[name].inputs.method, language);
      await fill(page, widest[name].inputs);
      await expectWidest(page, name, at);
      await expectNoOverflow(page, `${at} at 390 px`);
      await expectPanel(page, writes, language, name === "w1" && language === "zh");
    }
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language and theme with its own selects, then reloads FA-30. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = { zh, en }[language];
  await visible(page.getByRole("heading", { name: t["dr.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await page.getByRole("button", { name: t["dr.sample"], exact: true }).click();
  await expectSample(page);
}

/** FA-30 from the list of `host`: the sample, ✦, case a, then 390 px in zh and en. */
export async function walkFa30(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  await openFromList(page, { address, host }, "FA-30", `#/debt-restructuring?company=${host}`);
  await expectSample(page);
  const quotes = [expected.creditor.cost, unsigned(expected.creditor.gain), expected.debtor.gain];
  await interpretStatements(
    page,
    guard,
    "FA-30",
    [...quotes.map(money), "其他收益—债务重组收益"],
    zh["dr.explain"],
    keepsTablesClear(page),
  );
  await expectEquity(page);
  await expectNarrow(page, guard, "zh");
  await dress(page, "en", "green");
  try {
    await expectNarrow(page, guard, "en");
  } finally {
    await dress(page, "zh", "red");
  }
}
