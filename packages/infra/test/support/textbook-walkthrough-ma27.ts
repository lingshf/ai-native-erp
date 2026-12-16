// FAMA-65 (D1258) MA-27, the financial leverage step of the management-accounting walk, by
// keyboard alone: "Open MA-27" in the companies list opens by Tab and Enter, fills the sample and
// leaves no `sample` in the address; EBIT 1,600,000.00, DOL 1.88, EPS 0.8125 and 0.8250, DFL 1.23
// and 1.45, DTL 2.31 and 2.73, EBIT* 1,500,000.00 and EPS* 0.7500. In Chinese, ✦ opened by Enter
// quotes 1,500,000.00 and 0.8250 and says 增加债务; Esc returns focus to ✦. F → 1,500,000 (b) says
// the EPS are equal, F → 2,600,000 (d) leaves plan B's two leverage cells n/a, F → 3,000,000 (ri)
// leaves only the rule's text and blocks ✦, and clearing M (n1) leaves no result and blocks ✦. At
// 390 px, wN in Chinese (green), wA in Chinese (red) and wS in English (green): every figure whole,
// the item column at least 8rem with no word broken inside it (D1253 ①), the tables scrolling
// inside themselves, nothing overflowing, and ✦ open covering the page; at 1180 px wS with ✦ open
// ends its table at the panel (rule 28). Nothing is written.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import {
  type FinancialLeverageContrast,
  type FinancialLeverageExpectation,
  type FinancialLeverageSampleInputs,
  ma27Contrasts,
  ma27Edges,
  ma27FinancialLeverage,
  ma27RuleBreaks,
} from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { financialLeverageEn as en } from "../../../web/src/financial-leverage/financial-leverage-labels-en.ts";
import { financialLeverageZh as zh } from "../../../web/src/financial-leverage/financial-leverage-labels.ts";
import { companyEn } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import {
  expectFrameClear,
  expectNoOverflow,
  expectOverlay,
  YIELD_FROM,
} from "./ai-interpret-layout.ts";
import { button, type Theme, visible } from "./business-events-gui.ts";
import { activate, interpretStatements, isFocused, tabTo } from "./textbook-walkthrough-keys.ts";
import { expectTheme, interpretPanel, money, type WriteGuard } from "./textbook-walkthrough.ts";
import { expectLayout } from "./textbook-walkthrough-ma27-layout.ts";

const NARROW = 390;
const texts = { zh, en } as const;
const { expected } = ma27FinancialLeverage;
const tables = (page: Page) => page.locator(".flv-table");
const field = (page: Page, name: keyof FinancialLeverageSampleInputs) =>
  page.locator(`#flv-${name}`);
const opener = (page: Page, language: Language) => button(page, texts[language]["flv.explain"]);

/** A figure as the page writes it: grouped, its places as computed, a minus sign for negatives. */
function shown(value: string): string {
  const negative = value.startsWith("-");
  const [integer = "0", fraction] = (negative ? value.slice(1) : value).split(".");
  const grouped = BigInt(integer).toLocaleString("en-US");
  return `${negative ? "\u2212" : ""}${grouped}${fraction === undefined ? "" : `.${fraction}`}`;
}

/** Every figure cell top to bottom: the two facts, the plans row by row, then EBIT* and EPS*. */
function figureCells(e: FinancialLeverageExpectation, language: Language): string[] {
  const plan = (value: string | null) =>
    value === null ? texts[language]["flv.notApplicable"] : shown(value);
  const rows = ["interest", "shares", "eps", "financialLeverage", "totalLeverage"] as const;
  return [
    shown(e.ebit),
    shown(e.operatingLeverage),
    ...rows.flatMap((row) => [plan(e.equityPlan[row]), plan(e.debtPlan[row])]),
    shown(e.indifferenceEbit),
    shown(e.indifferenceEps),
  ];
}

/** The three result tables show exactly the case's figures. */
async function expectFigures(
  page: Page,
  e: FinancialLeverageExpectation,
  language: Language,
  at: string,
) {
  await visible(tables(page).first());
  const cells = await tables(page).locator("td.num").allTextContents();
  assert.deepEqual(cells, figureCells(e, language), at);
}

/** Types the eight inputs in Tab order. */
async function fill(page: Page, inputs: FinancialLeverageSampleInputs) {
  for (const [name, value] of Object.entries(inputs))
    await field(page, name as keyof FinancialLeverageSampleInputs).fill(value);
}

/** No result table and ✦ blocked, with only `rule` (if any) shown. */
async function expectBlocked(page: Page, at: string, rule?: string) {
  if (rule) await visible(page.locator(".flv-rules").getByText(rule, { exact: true }));
  assert.equal(await tables(page).count(), 0, `${at}: no result`);
  const disabled = await opener(page, "zh").getAttribute("aria-disabled");
  assert.equal(disabled, "true", `${at}: ✦ blocked`);
}

/** Steps 4–7 in Chinese: b's equal EPS, d's n/a plan B, ri's rule only, then n1's empty M. */
async function expectContrasts(page: Page) {
  const fixed = field(page, "fixedOperatingCost");
  await fixed.fill("1500000");
  await expectFigures(page, ma27Contrasts.indifferent.expected, "zh", "MA-27 b");
  await visible(page.locator(".flv-choice").getByText("两方案的每股收益相等", { exact: false }));
  await fixed.fill("2600000");
  await expectFigures(page, ma27Contrasts.debtNotApplicable.expected, "zh", "MA-27 d");
  await fixed.fill("3000000");
  const [ri] = ma27RuleBreaks;
  assert.ok(ri, "MA-27 has the rule break ri");
  await expectBlocked(page, "MA-27 ri", zh[`flv.rule.${ri.issues[0]}` as keyof typeof zh]);
  await fixed.fill(ma27FinancialLeverage.inputs.fixedOperatingCost);
  await expectFigures(page, expected, "zh", "MA-27 back to the sample");
  await field(page, "contributionMargin").fill("");
  await expectBlocked(page, "MA-27 n1");
  await field(page, "contributionMargin").fill(ma27FinancialLeverage.inputs.contributionMargin);
}

/** ✦ opened by keyboard, `whileOpen` checked, then closed by Esc with focus back on ✦. */
async function withPanel(
  page: Page,
  writes: WriteGuard,
  language: Language,
  at: string,
  whileOpen: (panel: Locator) => Promise<void>,
) {
  await writes.unchanged(at, async () => {
    await activate(page, opener(page, language));
    const panel = interpretPanel(page, language);
    await visible(panel);
    await whileOpen(panel);
    await tabTo(page, button(panel, interpretLabels[language].collapse));
    await page.keyboard.press("Escape");
    await panel.waitFor({ state: "detached" });
  });
  assert.ok(await isFocused(opener(page, language)), `${at}: focus returns to ✦`);
}

/** At `width`, runs `work` and restores the viewport. */
async function atWidth(page: Page, width: number, work: () => Promise<void>) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width, height: 844 });
  try {
    await work();
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** At 390 px, the witness `name` in the page's language; ✦ open covers the page. */
async function expectNarrow(
  page: Page,
  writes: WriteGuard,
  language: Language,
  [name, witness]: [string, FinancialLeverageContrast],
) {
  const at = `MA-27 ${name} ${language}`;
  await atWidth(page, NARROW, async () => {
    await fill(page, witness.inputs);
    await expectFigures(page, witness.expected, language, at);
    await expectLayout(page, at);
    await expectNoOverflow(page, `${at} at 390 px`);
    await withPanel(page, writes, language, `${at} with ✦`, (panel) =>
      expectOverlay(page, panel, NARROW),
    );
  });
}

/** At YIELD_FROM, wS with ✦ open: the indifference table's numbers end at the panel (rule 28). */
async function expectBeside(page: Page, writes: WriteGuard, language: Language) {
  await atWidth(page, YIELD_FROM, async () => {
    await fill(page, ma27Edges.widestIndifference.inputs);
    const at = `MA-27 wS ${language} at ${YIELD_FROM} px`;
    await withPanel(page, writes, language, at, async (panel) => {
      const frames = await page
        .locator(".grid-wrap")
        .filter({ has: tables(page) })
        .all();
      assert.equal(frames.length, 3, `${at}: three framed tables`);
      for (const frame of frames) {
        await expectFrameClear(frame, panel, { name: at, cells: ".num" });
      }
    });
  });
}

/** Switches the shell's language and theme with its own selects, then reloads MA-27. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = texts[language];
  await visible(page.getByRole("heading", { name: t["flv.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await page.getByRole("button", { name: t["flv.sample"], exact: true }).click();
  await expectFigures(page, expected, language, `MA-27 ${language}`);
}

/** Opens MA-27 from the sample list at `list` by Tab and Enter, ✦ by keyboard, then 390 px. */
export async function walkMa27(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  const link = page.getByRole("link", { name: `${companyEn["co.open"]} MA-27`, exact: true });
  await activate(page, link);
  await page.waitForURL((url) => url.hash.startsWith("#/management/financial-leverage"));
  await expectFigures(page, expected, "en", "MA-27");
  assert.ok(!page.url().includes("sample="), "MA-27: the address keeps no sample");
  await dress(page, "zh", "green");
  try {
    const quotes = [money(expected.indifferenceEbit), shown(expected.debtPlan.eps), "增加债务"];
    await interpretStatements(page, writes, "MA-27", quotes, zh["flv.explain"]);
    await expectContrasts(page);
    await expectNarrow(page, writes, "zh", ["wN", ma27Edges.lowestEps]);
    await dress(page, "zh", "red");
    await expectNarrow(page, writes, "zh", ["wA", ma27Edges.widestEquityLeverage]);
  } finally {
    await dress(page, "en", "green");
  }
  await expectNarrow(page, writes, "en", ["wS", ma27Edges.widestIndifference]);
  await expectBeside(page, writes, "en");
}
