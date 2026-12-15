// FAMA-61 (D1233) MA-26, the optimal cash balance step of the management-accounting walk (en,
// green), by keyboard alone: "Open MA-26" in the companies list opens by Tab and Enter, fills the
// sample and leaves no `sample` in the address; C* is 60,000.00, the totals 3,600.00 and 4,080.00
// and Δ 480.00. ✦ opened by Enter quotes 60,000.00 and says above; Esc returns focus to ✦. In
// Chinese (red), C0 → 30000 gives the current total 4,500.00, Δ 900.00 and "低于". At 390 px,
// cases w2 (the widest Δ) and w5 (the widest costs) in English (green) and Chinese (red): the
// figures shown whole, the table scrolling inside itself, nothing overflowing or broken across
// lines with ✦ closed, and ✦ open covering the page (rule 28). At 1180 px, w2 with ✦ open ends its
// table at the panel. Nothing is written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import {
  type OptimalCashBalanceExpectation,
  type OptimalCashBalanceSampleInputs,
  ma26Contrasts,
  ma26OptimalCashBalance,
} from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { optimalCashBalanceEn as en } from "../../../web/src/optimal-cash-balance/optimal-cash-balance-labels-en.ts";
import { optimalCashBalanceZh as zh } from "../../../web/src/optimal-cash-balance/optimal-cash-balance-labels.ts";
import { companyEn } from "../../../web/src/ui/company-labels.ts";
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

const NARROW = 390;
const widest = { w2: ma26Contrasts.widestDelta, w5: ma26Contrasts.widestCosts } as const;
const table = (page: Page) => page.locator(".ocb-table");

/** The formula line's C*, the total cost row (optimal, current) and Δ in the claim, as shown. */
async function expectCosts(
  page: Page,
  { optimal, current, delta }: OptimalCashBalanceExpectation,
  at: string,
) {
  const row = table(page).locator(".ocb-total td");
  await visible(row.first());
  assert.deepEqual(
    await row.allTextContents(),
    [money(optimal.totalCost), money(current.totalCost)],
    at,
  );
  const formula = await page.locator(".ocb-formula").textContent();
  assert.ok(formula?.includes(money(optimal.balance)), `${at}: C* in the formula line`);
  await visible(page.getByText(money(delta), { exact: false }).first());
}

/** Types the four inputs. */
async function fill(page: Page, inputs: OptimalCashBalanceSampleInputs) {
  for (const [field, value] of Object.entries(inputs))
    await page.locator(`#ocb-${field}`).fill(value);
}

/** ✦ opened by keyboard, `whileOpen` checked, then closed by Esc with focus back on ✦. */
async function withPanel(
  page: Page,
  writes: WriteGuard,
  language: Language,
  at: string,
  whileOpen: (panel: ReturnType<typeof interpretPanel>) => Promise<void>,
) {
  const opener = button(page, { zh, en }[language]["ocb.explain"]);
  await writes.unchanged(at, async () => {
    await activate(page, opener);
    const panel = interpretPanel(page, language);
    await visible(panel);
    await whileOpen(panel);
    await tabTo(page, button(panel, interpretLabels[language].collapse));
    await page.keyboard.press("Escape");
    await panel.waitFor({ state: "detached" });
  });
  assert.ok(await isFocused(opener), `${at}: focus returns to ✦`);
}

/** At 390 px, w2 and w5: the figures whole and unbroken, no overflow; ✦ open covers the page. */
async function expectNarrow(page: Page, writes: WriteGuard, language: Language) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: NARROW, height: 844 });
  try {
    for (const name of ["w2", "w5"] as const) {
      const at = `MA-26 ${name} ${language}`;
      await fill(page, widest[name].inputs);
      await expectCosts(page, widest[name].expected, at);
      await expectTableContained(page, table(page), at);
      const layout = await brokenWords(page, ".ocb-table");
      assert.equal(layout.tables, 1, `${at}: the cost table`);
      assert.deepEqual(layout.broken, [], `${at}: numbers kept on one line`);
      await expectNoOverflow(page, `${at} at 390 px`);
      await withPanel(page, writes, language, `${at} with ✦`, (panel) =>
        expectOverlay(page, panel, NARROW),
      );
    }
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** At YIELD_FROM, w2 with ✦ open: the scrolled table's numbers end at the panel (rule 28). */
async function expectBeside(page: Page, writes: WriteGuard, language: Language) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: YIELD_FROM, height: 844 });
  try {
    await fill(page, widest.w2.inputs);
    const frame = page.locator(".grid-wrap").filter({ has: table(page) });
    await withPanel(page, writes, language, `MA-26 w2 ${language} at ${YIELD_FROM} px`, (panel) =>
      expectFrameClear(frame, panel, { name: "MA-26 costs", cells: ".num" }),
    );
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language and theme with its own selects, then reloads MA-26. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = { zh, en }[language];
  await visible(page.getByRole("heading", { name: t["ocb.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await page.getByRole("button", { name: t["ocb.sample"], exact: true }).click();
  await expectCosts(page, ma26OptimalCashBalance.expected, `MA-26 ${language}`);
}

/** C0 → 30000 (case b): the current total 4,500.00, Δ 900.00 and the page says below (zh). */
async function expectBelow(page: Page) {
  await page.locator("#ocb-currentBalance").fill("30000");
  await expectCosts(page, ma26Contrasts.below.expected, "MA-26 b");
  await visible(page.getByText("低于最佳现金持有量", { exact: false }));
}

/** Opens MA-26 from the sample list at `list` by Tab and Enter, ✦ by keyboard, then 390 px. */
export async function walkMa26(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  const link = page.getByRole("link", { name: `${companyEn["co.open"]} MA-26`, exact: true });
  await activate(page, link);
  await page.waitForURL((url) => url.hash.startsWith("#/management/optimal-cash-balance"));
  const { expected } = ma26OptimalCashBalance;
  await expectCosts(page, expected, "MA-26");
  assert.ok(!page.url().includes("sample="), "MA-26: the address keeps no sample");
  const quotes = [money(expected.optimal.balance), "is above the optimal cash balance"];
  await interpretStatements(page, writes, "MA-26", quotes, en["ocb.explain"], undefined, "en");
  await expectNarrow(page, writes, "en");
  await dress(page, "zh", "red");
  try {
    await expectBelow(page);
    await expectNarrow(page, writes, "zh");
    await expectBeside(page, writes, "zh");
  } finally {
    await dress(page, "en", "green");
  }
}
