// FAMA-98 (D1364): FA-48's page as the GUI tests read it — the timing choice and three numbers,
// the price table and the year-by-year table (none under the expedient), the two claim sentences
// and the footnotes — shared by the teaching-sample E2E (textbook-sample-fa48-gui) and the FA walk
// (textbook-walkthrough-fa48).
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import { vi } from "vitest";
import type {
  SignificantFinancingNumberField,
  SignificantFinancingTiming,
} from "@erp/core/contracts/significant-financing";
import type {
  SignificantFinancingContrast,
  SignificantFinancingSampleInputs,
} from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { significantFinancingEn as en } from "../../../web/src/significant-financing/significant-financing-labels-en.ts";
import { significantFinancingZh as zh } from "../../../web/src/significant-financing/significant-financing-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { button, visible } from "./business-events-gui.ts";
import {
  claimSentences,
  PRICE_ROWS,
  scheduleColumns,
  type TableKey,
  tableCells,
  tablesOf,
} from "./significant-financing-gui-cells.ts";
import { activate, isFocused, tabTo } from "./textbook-walkthrough-keys.ts";
import { interpretPanel, type WriteGuard } from "./textbook-walkthrough.ts";

export const sfcTexts = { zh, en } as const;

export const field = (page: Page, name: SignificantFinancingNumberField) =>
  page.locator(`#sfc-${name}`);
/** One of the two timing radios, named by its option text. */
export const timingRadio = (page: Page, language: Language, timing: SignificantFinancingTiming) =>
  page.getByRole("radio", { name: sfcTexts[language][`sfc.timing.${timing}`], exact: true });
/** ✦, named by its aria-label. */
export const opener = (page: Page, language: Language) =>
  button(page, sfcTexts[language]["sfc.explain"]);
/** The sample button, which refills the choice and all three numbers. */
export const sampleButton = (page: Page, language: Language) =>
  page.getByRole("button", { name: sfcTexts[language]["sfc.sample"], exact: true });
export const table = (page: Page, language: Language, key: TableKey) =>
  page.getByRole("table", { name: sfcTexts[language][key], exact: true });
/** Table 1, the consideration, the transaction price and the financing component. */
export const firstTable = (page: Page, language: Language) => table(page, language, "sfc.price");
/** The result tables, as the 390 px layout reads them. */
export const RESULT_TABLES = ".sfc-table";

/** The timing by keyboard: Tab to the checked radio, then an arrow key to the other one. */
export async function chooseTiming(
  page: Page,
  language: Language,
  timing: SignificantFinancingTiming,
) {
  const target = timingRadio(page, language, timing);
  if (await target.isChecked()) return;
  const other = timingRadio(page, language, timing === "deferred" ? "advance" : "deferred");
  await tabTo(page, other);
  await page.keyboard.press(timing === "advance" ? "ArrowDown" : "ArrowUp");
  await vi.waitFor(async () => assert.ok(await target.isChecked(), `${timing} chosen`));
}

/** Sets the values given, in Tab order; a timing is chosen by keyboard first. */
export async function fillFa48(
  page: Page,
  language: Language,
  { timing, ...values }: Partial<SignificantFinancingSampleInputs>,
) {
  if (timing) await chooseTiming(page, language, timing as SignificantFinancingTiming);
  for (const [name, value] of Object.entries(values))
    await field(page, name as SignificantFinancingNumberField).fill(value);
}

/** The choice and the three numbers read back from the page. */
export async function expectFa48Inputs(
  page: Page,
  language: Language,
  { timing, ...values }: SignificantFinancingSampleInputs,
  at: string,
) {
  const chosen = timingRadio(page, language, timing as SignificantFinancingTiming);
  assert.ok(await chosen.isChecked(), `${at}: ${timing} chosen`);
  for (const [name, value] of Object.entries(values)) {
    const shown = await field(page, name as SignificantFinancingNumberField).inputValue();
    assert.equal(shown, value, `${at}: ${name}`);
  }
}

/** Each shown table's column headers and row names, in the page's order. */
function tableHeads(language: Language, contrast: SignificantFinancingContrast) {
  const t = sfcTexts[language];
  const years = contrast.expected.schedule.map((_, index) =>
    t["sfc.row.year"].replace("{year}", String(index + 1)),
  );
  const heads = {
    "sfc.price": {
      columns: [t["sfc.item"], t["sfc.col.amount"]],
      rows: PRICE_ROWS.map((row) => t[row]),
    },
    "sfc.schedule": {
      columns: scheduleColumns(contrast).map((column) => t[column]),
      rows: [...years, t["sfc.row.total"]],
    },
  };
  return tablesOf(contrast).map((key) => ({ key, ...heads[key] }));
}

/**
 * The page shows the case's tables with their headers, rows and figures in order, its two claims
 * and the footnotes: table 2's note only beside table 2.
 */
export async function expectSignificantFinancing(
  page: Page,
  language: Language,
  contrast: SignificantFinancingContrast,
  at: string,
) {
  const t = sfcTexts[language];
  await visible(firstTable(page, language));
  const heads = tableHeads(language, contrast);
  assert.equal(await page.locator(RESULT_TABLES).count(), heads.length, `${at}: the tables`);
  const expected = tableCells(contrast);
  for (const [index, { key, columns, rows }] of heads.entries()) {
    const shown = table(page, language, key);
    const head = await shown.locator("thead th").allTextContents();
    assert.deepEqual(head, columns, `${at}: ${t[key]} columns`);
    const names = await shown.locator("tbody th[scope=row]").allTextContents();
    assert.deepEqual(names, rows, `${at}: ${t[key]} rows`);
    const cells = await shown.locator("tbody td.num").allTextContents();
    assert.deepEqual(cells, expected[index], `${at}: ${t[key]}`);
  }
  const claims = await page.locator(".sfc-claim").allTextContents();
  assert.deepEqual(claims, claimSentences(language, contrast), `${at}: the claims`);
  await visible(page.locator("p.sfc-note").getByText(t["sfc.rounding"], { exact: true }));
  const note = page.locator("p.sfc-note").getByText(t["sfc.scheduleNote"], { exact: true });
  assert.equal(await note.count(), heads.length - 1, `${at}: table 2's note`);
}

/** ✦'s blocked reason naming `name`: the first marked field (`fix`) or the first empty one. */
export function fieldReason(
  language: Language,
  kind: "fix" | "missing",
  name: SignificantFinancingNumberField,
) {
  const t = sfcTexts[language];
  const text = t[kind === "fix" ? "sfc.fixField" : "sfc.missingField"];
  return text.replace("{field}", t[`sfc.${name}`]);
}

/** The hint under the interval holding a fraction. */
export async function expectWholeHint(page: Page, language: Language, at: string) {
  const hint = page.locator("#sfc-years-issue");
  await visible(hint);
  assert.equal(await hint.textContent(), sfcTexts[language]["sfc.issue.whole"], `${at}: hint`);
}

/** ✦ blocked for `reason`, with no result table: its title and the page's note both say it. */
export async function expectBlockedReason(
  page: Page,
  language: Language,
  reason: string,
  at: string,
) {
  const star = opener(page, language);
  assert.equal(await star.getAttribute("aria-disabled"), "true", `${at}: ✦ aria-disabled`);
  assert.equal(await star.getAttribute("title"), reason, `${at}: ✦ title`);
  await visible(page.locator(".sfc-results > p.sfc-note").getByText(reason, { exact: true }));
  assert.equal(await page.locator(RESULT_TABLES).count(), 0, `${at}: no result`);
}

/**
 * D1343 / D1344 宽度: at 390 px no table scrolls sideways inside its frame, except that with the
 * widest input (`mayScroll`, w) a table may, in a frame that scrolls (.scroll-hint).
 */
export async function expectTableFrames(page: Page, at: string, mayScroll: boolean) {
  const frames = await page.locator(RESULT_TABLES).evaluateAll((tables) =>
    tables.map((element) => {
      const wrap = element.closest(".grid-wrap") as HTMLElement;
      return {
        table: element.getAttribute("aria-label"),
        scrollHint: wrap.classList.contains("scroll-hint"),
        overflowX: getComputedStyle(wrap).overflowX,
        scroll: wrap.scrollWidth,
        client: wrap.clientWidth,
      };
    }),
  );
  assert.ok(frames.length > 0, `${at}: a table frame`);
  for (const { scrollHint, overflowX, ...frame } of frames) {
    if (frame.scroll <= frame.client) continue;
    const scrolls = mayScroll && scrollHint && ["auto", "scroll"].includes(overflowX);
    assert.ok(scrolls, `${at}: a table scrolls ${JSON.stringify({ ...frame, overflowX })}`);
  }
}

/** ✦ opened by keyboard without sending, `whileOpen` checked, then Esc with focus back on ✦. */
export async function withPanel(
  page: Page,
  writes: WriteGuard,
  { language, at }: { language: Language; at: string },
  whileOpen: (panel: Locator) => Promise<void>,
) {
  const star = opener(page, language);
  await writes.unchanged(at, async () => {
    await activate(page, star);
    const panel = interpretPanel(page, language);
    await visible(panel);
    await whileOpen(panel);
    await tabTo(page, button(panel, interpretLabels[language].collapse));
    await page.keyboard.press("Escape");
    await panel.waitFor({ state: "detached" });
  });
  assert.ok(await isFocused(star), `${at}: focus returns to ✦`);
}
