// FAMA-60 (D1232) MA-25, the credit policy step of the management-accounting walk (en, green), by
// keyboard alone: "Open MA-25" in the companies list opens by Tab and Enter, fills the sample and
// leaves no `sample` in the address; the pre-tax profits are 8,776,000.00 and 10,440,000.00 and
// Δ 1,664,000.00. ✦ opened by Enter quotes 1,664,000.00 and says adopt; Esc returns focus to ✦.
// In Chinese (red), v → 100 gives Δ −780,000.00 and "应维持现行信用政策". At 390 px, cases w1 and
// w2 (the widest figures) in English (green) and Chinese (red): the figures shown whole, the table
// scrolling inside itself, nothing overflowing or broken across lines with ✦ closed, and ✦ open
// covering the page (rule 28). At 1180 px, w2 with ✦ open ends its table at the panel. Nothing is
// written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import {
  type CreditPolicyExpectation,
  type CreditPolicySampleInputs,
  ma25Contrasts,
  ma25CreditPolicy,
} from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { creditPolicyEn as en } from "../../../web/src/credit-policy/credit-policy-labels-en.ts";
import { creditPolicyZh as zh } from "../../../web/src/credit-policy/credit-policy-labels.ts";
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
const widest = { w1: ma25Contrasts.widestAdopt, w2: ma25Contrasts.widestKeep } as const;
const table = (page: Page) => page.locator(".cp-table");

/** The pre-tax profit row: current, proposed and Δ, as shown. */
async function expectProfits(
  page: Page,
  { current, proposed, delta }: CreditPolicyExpectation,
  at: string,
) {
  const row = table(page).locator(".cp-total td");
  await visible(row.first());
  const shown = await row.allTextContents();
  assert.deepEqual(
    shown,
    [current, proposed, delta].map((column) => money(column.result)),
    at,
  );
}

/** Types every input, the shared rates first, then each plan's fields. */
async function fill(page: Page, { current, proposed, ...shared }: CreditPolicySampleInputs) {
  const fields = [
    ...Object.entries(shared),
    ...Object.entries(current).map(([name, value]) => [`current-${name}`, value]),
    ...Object.entries(proposed).map(([name, value]) => [`proposed-${name}`, value]),
  ];
  for (const [id, value] of fields) await page.locator(`#cp-${id}`).fill(value);
}

/** ✦ opened by keyboard, `whileOpen` checked, then closed by Esc with focus back on ✦. */
async function withPanel(
  page: Page,
  writes: WriteGuard,
  language: Language,
  at: string,
  whileOpen: (panel: ReturnType<typeof interpretPanel>) => Promise<void>,
) {
  const opener = button(page, { zh, en }[language]["cp.explain"]);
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

/** At 390 px, w1 and w2: the figures whole and unbroken, no overflow; ✦ open covers the page. */
async function expectNarrow(page: Page, writes: WriteGuard, language: Language) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: NARROW, height: 844 });
  try {
    for (const name of ["w1", "w2"] as const) {
      const at = `MA-25 ${name} ${language}`;
      await fill(page, widest[name].inputs);
      await expectProfits(page, widest[name].expected, at);
      await expectTableContained(page, table(page), at);
      const layout = await brokenWords(page, ".cp-table");
      assert.equal(layout.tables, 1, `${at}: the comparison table`);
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
    await withPanel(page, writes, language, `MA-25 w2 ${language} at ${YIELD_FROM} px`, (panel) =>
      expectFrameClear(frame, panel, { name: "MA-25 comparison", cells: ".num" }),
    );
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language and theme with its own selects, then reloads MA-25. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = { zh, en }[language];
  await visible(page.getByRole("heading", { name: t["cp.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await page.getByRole("button", { name: t["cp.sample"], exact: true }).click();
  await expectProfits(page, ma25CreditPolicy.expected, `MA-25 ${language}`);
}

/** v → 100 (case v100): sales grow, yet Δ is −780,000.00 and the page says keep (zh). */
async function expectNoMargin(page: Page) {
  await page.locator("#cp-variableCostRate").fill("100");
  await expectProfits(page, ma25Contrasts.noMargin.expected, "MA-25 v100");
  await visible(page.getByText("应维持现行信用政策", { exact: false }));
}

/** Opens MA-25 from the sample list at `list` by Tab and Enter, ✦ by keyboard, then 390 px. */
export async function walkMa25(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  const link = page.getByRole("link", { name: `${companyEn["co.open"]} MA-25`, exact: true });
  await activate(page, link);
  await page.waitForURL((url) => url.hash.startsWith("#/management/credit-policy"));
  const { expected } = ma25CreditPolicy;
  await expectProfits(page, expected, "MA-25");
  assert.ok(!page.url().includes("sample="), "MA-25: the address keeps no sample");
  const quotes = [money(expected.delta.result), "adopt the proposed credit policy"];
  await interpretStatements(page, writes, "MA-25", quotes, en["cp.explain"], undefined, "en");
  await expectNarrow(page, writes, "en");
  await dress(page, "zh", "red");
  try {
    await expectNoMargin(page);
    await expectNarrow(page, writes, "zh");
    await expectBeside(page, writes, "zh");
  } finally {
    await dress(page, "en", "green");
  }
}
