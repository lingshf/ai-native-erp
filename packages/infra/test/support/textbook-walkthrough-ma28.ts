// FAMA-68 (D1265) MA-28, the dividend-policy step of the management-accounting walk, by keyboard
// alone: "Open MA-28" in the companies list opens by Tab and Enter, fills the sample and leaves no
// `sample` in the address; E 1,080,000.00, Dr 920,000.00, Rr 1,080,000.00, Xr 0.00, Dp
// 800,000.00, Rp 1,200,000.00 and Δ 120,000.00. In Chinese, ✦ opened by Enter quotes 920,000.00
// and 800,000.00 and says 剩余股利政策; Esc returns focus to ✦. NI → 1,000,000 (a) pays no residual
// dividend and raises 80,000.00 with Δ −400,000.00, p → 0 (h) says both policies pay the same, and
// clearing NI leaves no result and blocks ✦. At 390 px, w3 in Chinese (green), w1 in Chinese (red)
// and w2 in English (green): every figure whole, the item column at least 8rem with no word broken
// inside it (D1253 ①), the table scrolling inside itself, nothing overflowing, and ✦ open covering
// the page. Nothing is written.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import {
  type DividendPolicyContrast,
  type DividendPolicyExpectation,
  type DividendPolicySampleInputs,
  ma28Contrasts,
  ma28DividendPolicy,
} from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { dividendPolicyEn as en } from "../../../web/src/dividend-policy/dividend-policy-labels-en.ts";
import { dividendPolicyZh as zh } from "../../../web/src/dividend-policy/dividend-policy-labels.ts";
import { companyEn } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectNoOverflow, expectOverlay } from "./ai-interpret-layout.ts";
import { button, type Theme, visible } from "./business-events-gui.ts";
import { activate, interpretStatements, isFocused, tabTo } from "./textbook-walkthrough-keys.ts";
import { expectTheme, interpretPanel, money, type WriteGuard } from "./textbook-walkthrough.ts";
import { expectItemLayout } from "./textbook-walkthrough-ma27-layout.ts";

const NARROW = 390;
const TABLE = ".dvp-table";
const texts = { zh, en } as const;
const { expected } = ma28DividendPolicy;
const field = (page: Page, name: keyof DividendPolicySampleInputs) => page.locator(`#dvp-${name}`);
const opener = (page: Page, language: Language) => button(page, texts[language]["dvp.explain"]);

/** An amount as the page writes it: `money()`'s grouping with a minus sign (U+2212) if negative. */
const shown = (value: string) =>
  value.startsWith("-") ? `\u2212${money(value.slice(1))}` : money(value);

/** The seven amounts E to Δ, top to bottom. */
const figureCells = (e: DividendPolicyExpectation) =>
  [
    e.equityNeed,
    e.residualDividend,
    e.residualRetained,
    e.externalEquity,
    e.fixedDividend,
    e.fixedRetained,
    e.difference,
  ].map(shown);

/** The comparison table shows exactly the case's figures. */
async function expectFigures(page: Page, e: DividendPolicyExpectation, at: string) {
  await visible(page.locator(TABLE));
  const cells = await page.locator(`${TABLE} td.num`).allTextContents();
  assert.deepEqual(cells, figureCells(e), at);
}

/** Types the four inputs in Tab order. */
async function fill(page: Page, inputs: DividendPolicySampleInputs) {
  for (const [name, value] of Object.entries(inputs))
    await field(page, name as keyof DividendPolicySampleInputs).fill(value);
}

/** Steps 4–6 in Chinese: a's shortfall, h's equal dividends, then an empty NI. */
async function expectContrasts(page: Page) {
  const income = field(page, "netIncome");
  await income.fill("1000000");
  await expectFigures(page, ma28Contrasts.shortfall.expected, "MA-28 a");
  await field(page, "payoutRatio").fill("0");
  await expectFigures(page, ma28Contrasts.neitherPays.expected, "MA-28 h");
  await visible(page.locator(".dvp-claim").getByText("两种政策的股利相同", { exact: false }));
  await income.fill("");
  assert.equal(await page.locator(TABLE).count(), 0, "MA-28 NI cleared: no result");
  const disabled = await opener(page, "zh").getAttribute("aria-disabled");
  assert.equal(disabled, "true", "MA-28 NI cleared: ✦ blocked");
  await fill(page, ma28DividendPolicy.inputs);
  await expectFigures(page, expected, "MA-28 back to the sample");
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

/** At 390 px, the witness `name` in the page's language; ✦ open covers the page. */
async function expectNarrow(
  page: Page,
  writes: WriteGuard,
  language: Language,
  [name, witness]: [string, DividendPolicyContrast],
) {
  const at = `MA-28 ${name} ${language}`;
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: NARROW, height: 844 });
  try {
    await fill(page, witness.inputs);
    await expectFigures(page, witness.expected, at);
    await expectItemLayout(page, TABLE, 1, at);
    await expectNoOverflow(page, `${at} at 390 px`);
    await withPanel(page, writes, language, `${at} with ✦`, (panel) =>
      expectOverlay(page, panel, NARROW),
    );
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language and theme with its own selects, then reloads MA-28. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = texts[language];
  await visible(page.getByRole("heading", { name: t["dvp.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await page.getByRole("button", { name: t["dvp.sample"], exact: true }).click();
  await expectFigures(page, expected, `MA-28 ${language}`);
}

/** Opens MA-28 from the sample list at `list` by Tab and Enter, ✦ by keyboard, then 390 px. */
export async function walkMa28(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  const link = page.getByRole("link", { name: `${companyEn["co.open"]} MA-28`, exact: true });
  await activate(page, link);
  await page.waitForURL((url) => url.hash.startsWith("#/management/dividend-policy"));
  await expectFigures(page, expected, "MA-28");
  assert.ok(!page.url().includes("sample="), "MA-28: the address keeps no sample");
  await dress(page, "zh", "green");
  try {
    const quotes = [
      money(expected.residualDividend),
      money(expected.fixedDividend),
      "剩余股利政策",
    ];
    await interpretStatements(page, writes, "MA-28", quotes, zh["dvp.explain"]);
    await expectContrasts(page);
    await expectNarrow(page, writes, "zh", ["w3", ma28Contrasts.w3]);
    await dress(page, "zh", "red");
    await expectNarrow(page, writes, "zh", ["w1", ma28Contrasts.w1]);
  } finally {
    await dress(page, "en", "green");
  }
  await expectNarrow(page, writes, "en", ["w2", ma28Contrasts.w2]);
}
