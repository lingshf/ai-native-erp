// FAMA-69 (D1271) FA-36, the accounting-policy-change step of the financial-accounting walk (zh,
// red), by keyboard alone: "打开 FA-36" in the companies list fills the sample and leaves no
// `sample` in the address; the effect table shows its nine figures, 900,000.00 and 150,000.00
// among them. ✦ opened by Enter quotes 900,000.00 and 150,000.00 and says 追溯调整法; Esc returns
// focus to ✦. At 1440 × 900 and 1440 × 1000 the sample and w2 keep the panel title, ✦ and the
// first row in view with ✦ open (textbook-walkthrough-fa36-view.ts). Case a shows C −600,000.00
// and says opening retained earnings fall; case c
// (practicability “不能”) shows the first five rows as 不计算 and R and U as 0.00, applied
// prospectively; clearing A0 (n1) leaves no result and blocks ✦. At 390 px, w1 in Chinese (red),
// w2 in English (green), w4 in Chinese (green) and c in English (red) show their figures whole,
// scroll inside the table only, nothing overflows and no number is broken across lines; ✦ opened
// there covers the page (D947). w1's ✦ at YIELD_FROM leaves the table clear of the panel, once.
// Nothing is written.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import {
  type AccountingPolicyChangeContrast,
  type AccountingPolicyChangeSampleInputs,
  fa36AccountingPolicyChange,
  fa36Contrasts,
} from "@erp/core/textbook";
import { accountingPolicyChangeEn as en } from "../../../web/src/accounting-policy-change/accounting-policy-change-labels-en.ts";
import { accountingPolicyChangeZh as zh } from "../../../web/src/accounting-policy-change/accounting-policy-change-labels.ts";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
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
import { expectFa36InView } from "./textbook-walkthrough-fa36-view.ts";
import { brokenWords } from "./textbook-walkthrough-layout.ts";
import { expectTheme, interpretPanel, money, type WriteGuard } from "./textbook-walkthrough.ts";

const { cumulativeEffect, currentNetProfitEffect } = fa36AccountingPolicyChange.expected;
const texts = { zh, en } as const;
const table = (page: Page) => page.locator(".apc-table");
const cells = (page: Page) => table(page).locator("tbody td.num").allTextContents();
const claims = (page: Page) => page.locator(".apc-claim").allTextContents();
const field = (page: Page, name: keyof AccountingPolicyChangeSampleInputs) =>
  page.locator(`#apc-${name}`);

/** The nine cells T0, N0, T1, N1, C, R, U, T2 and N2; a null shows as not computed. */
function cellsOf(
  { expected: e }: Pick<AccountingPolicyChangeContrast, "expected">,
  language: Language = "zh",
) {
  const amounts = [
    e.earlierTaxEffect,
    e.priorOpeningAdjustment,
    e.priorTaxEffect,
    e.priorNetProfitAdjustment,
    e.cumulativeEffect,
    e.surplusReserveAdjustment,
    e.retainedEarningsAdjustment,
    e.currentTaxEffect,
    e.currentNetProfitEffect,
  ];
  const notComputed = texts[language]["apc.notComputed"];
  return amounts.map((amount) => (amount === null ? notComputed : money(amount)));
}

/** The effect column is exactly `shown`, in order. */
async function expectColumn(page: Page, at: string, shown: readonly string[]) {
  await visible(table(page));
  assert.deepEqual(await cells(page), shown, at);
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
  await expectFrameClear(frame, panel, { name: "FA-36 effect", cells: ".num" });
  await expectNoOverflow(page, "FA-36");
};

/** Fills the six fields in Tab order: the practicability is a select, the others are text. */
async function fill(page: Page, input: AccountingPolicyChangeSampleInputs) {
  for (const [name, value] of Object.entries(input) as [keyof typeof input, string][])
    if (name === "practicable") await field(page, name).selectOption(value);
    else await field(page, name).fill(value);
}

/** Steps 4–6: case a, then c by practicability “不能”, then n1's empty A0: no result, ✦ blocked. */
async function expectDecreaseProspectiveThenEmpty(page: Page) {
  await fill(page, fa36Contrasts.cumulativeDecrease.inputs);
  await expectColumn(page, "FA-36 a", cellsOf(fa36Contrasts.cumulativeDecrease));
  await expectClaim(page, "FA-36 a", "本年年初留存收益调减");
  await fill(page, fa36Contrasts.prospective.inputs);
  await expectColumn(page, "FA-36 c", cellsOf(fa36Contrasts.prospective));
  await expectClaim(page, "FA-36 c", "采用未来适用法");
  await field(page, "earlierDifference").fill("");
  const opener = button(page, zh["apc.explain"]);
  assert.equal(await table(page).count(), 0, "FA-36 n1: no result");
  assert.equal(await opener.getAttribute("aria-disabled"), "true", "FA-36 n1: ✦ blocked");
}

const NARROW = 390;
/** D1271 窄屏: each widest case and the prospective one once, in its own language and theme. */
const matrix = [
  { name: "w1", language: "zh", theme: "red" },
  { name: "w2", language: "en", theme: "green" },
  { name: "w4", language: "zh", theme: "green" },
  { name: "prospective", language: "en", theme: "red" },
] as const satisfies readonly {
  name: keyof typeof fa36Contrasts;
  language: Language;
  theme: Theme;
}[];

/** The case's figures, shown whole on one line, the table scrolling inside its frame. */
async function expectWidest(page: Page, at: string, shown: readonly string[]) {
  await expectColumn(page, at, shown);
  await expectTableContained(page, table(page), at);
  const layout = await brokenWords(page, ".apc-table");
  assert.equal(layout.tables, 1, `${at}: the effect table`);
  assert.deepEqual(layout.broken, [], `${at}: numbers kept on one line`);
}

/** ✦ by keyboard at 390 px covers the page (D947); with `wide`, at YIELD_FROM the table clears. */
async function expectPanel(page: Page, writes: WriteGuard, language: Language, wide: boolean) {
  const name = `FA-36 ${language} with ✦`;
  const opener = button(page, texts[language]["apc.explain"]);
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

/** Switches the shell's language and theme with its own selects, then reloads FA-36. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = texts[language];
  await visible(page.getByRole("heading", { name: t["apc.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await page.getByRole("button", { name: t["apc.sample"], exact: true }).click();
  await expectColumn(page, `FA-36 ${language}`, cellsOf(fa36AccountingPolicyChange, language));
}

/** At 390 px, the matrix: whole figures, no break or overflow, ✦ over; then zh and red again. */
async function expectNarrow(page: Page, writes: WriteGuard) {
  const viewport = page.viewportSize();
  try {
    for (const { name, language, theme } of matrix) {
      const at = `FA-36 ${name} ${language}`;
      await dress(page, language, theme);
      await page.setViewportSize({ width: NARROW, height: 844 });
      await fill(page, fa36Contrasts[name].inputs);
      await expectWidest(page, at, cellsOf(fa36Contrasts[name], language));
      await expectNoOverflow(page, `${at} at 390 px`);
      await expectPanel(page, writes, language, name === "w1");
      if (viewport) await page.setViewportSize(viewport);
    }
  } finally {
    if (viewport) await page.setViewportSize(viewport);
    await dress(page, "zh", "red");
  }
}

/** FA-36 from the list of `host`: the sample, ✦, cases a and c, n1, then the 390 px matrix. */
export async function walkFa36(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  const route = `#/accounting-policy-change?company=${host}`;
  await openFromList(page, { address, host }, "FA-36", route);
  await expectColumn(page, "FA-36", cellsOf(fa36AccountingPolicyChange));
  await interpretStatements(
    page,
    guard,
    "FA-36",
    [money(cumulativeEffect ?? ""), money(currentNetProfitEffect), "追溯调整法"],
    zh["apc.explain"],
  );
  await expectFa36InView(page, guard, (inputs) => fill(page, inputs));
  await expectDecreaseProspectiveThenEmpty(page);
  await expectNarrow(page, guard);
}
