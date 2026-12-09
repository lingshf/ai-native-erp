// FAMA-39 (D1090 AC3, AC5) MA-16, the variable and absorption costing step of the
// management-accounting walk (en, green, mouse): "Open MA-16" in the companies list fills the
// sample, the page shows both operating profits 56,000.00 and 80,000.00 and the 24,000.00
// difference, and ✦ quotes all three without covering either statement (PANEL-01). At 390 px, in
// English and in Chinese, the page does not overflow, the statements stack, and no amount or
// header word is broken across lines (S56 rule 3). Nothing is written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { ma16VariableCosting } from "@erp/core/textbook";
import { variableCostingEn as en } from "../../../web/src/management/variable-costing-labels-en.ts";
import { variableCostingZh as zh } from "../../../web/src/management/variable-costing-labels.ts";
import { companyEn } from "../../../web/src/ui/company-labels.ts";
import { expectClear, expectNoOverflow } from "./ai-interpret-layout.ts";
import { button, visible } from "./business-events-gui.ts";
import {
  interpretByMouse,
  interpretPanel,
  money,
  type WriteGuard,
} from "./textbook-walkthrough.ts";

const { variableCosting, absorptionCosting, difference } = ma16VariableCosting.expected;
const statement = (page: Page, name: string) => page.getByRole("table", { name, exact: true });

/** Both statements' operating profit rows and the difference in the summary. */
async function expectFigures(page: Page) {
  const profit = en["variableCosting.line.operatingProfit"];
  for (const [name, value] of [
    [en["variableCosting.variableTable"], variableCosting.operatingProfit],
    [en["variableCosting.absorptionTable"], absorptionCosting.operatingProfit],
  ] as const) {
    const row = statement(page, name).getByRole("row", { name: new RegExp(`^${profit}`, "u") });
    await visible(row.getByText(money(value), { exact: true }));
  }
  const summary = page.locator(".variable-costing-summary");
  await visible(summary.getByText(money(difference), { exact: true }));
}

/**
 * Amount cells and header words whose boxes span more than one line: a Range over each run of
 * non-Han characters, its client rects' tops compared (as textbook-walkthrough-fa20.ts).
 */
const brokenWords = (page: Page) =>
  page.locator(".variable-costing-table").evaluateAll((tables) => {
    const broken: string[] = [];
    for (const cell of tables.flatMap((t) => [...t.querySelectorAll("thead th, td.num")])) {
      const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        for (const word of (node.textContent ?? "").matchAll(/[^\s\p{Script=Han}]+/gu)) {
          const range = document.createRange();
          range.setStart(node, word.index);
          range.setEnd(node, word.index + word[0].length);
          const tops = new Set([...range.getClientRects()].map((rect) => Math.round(rect.top)));
          if (tops.size > 1) broken.push(word[0]);
        }
      }
    }
    return { tables: tables.length, broken };
  });

/** At 390 px in the page's current language: three tables, no broken word, no overflow. */
async function expectNarrow(page: Page, language: string) {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 });
  try {
    const layout = await brokenWords(page);
    assert.equal(layout.tables, 3, `MA-16 ${language}: two statements and the reconciliation`);
    assert.deepEqual(layout.broken, [], `MA-16 ${language}: words kept on one line`);
    await expectNoOverflow(page, `MA-16 ${language} at 390 px`);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language with its own select and waits for the page title in it. */
async function speak(page: Page, language: "zh" | "en") {
  await page.locator("#workspace-language").selectOption(language);
  const title = { zh, en }[language]["variableCosting.title"];
  await visible(page.getByRole("heading", { name: title, exact: true }));
}

/** Opens MA-16 from the sample list at `list`, checks the figures, ✦, then 390 px in en and zh. */
export async function walkMa16(page: Page, writes: WriteGuard, list: string) {
  await page.goto(list);
  await page.getByRole("link", { name: `${companyEn["co.open"]} MA-16`, exact: true }).click();
  await page.waitForURL((url) => url.hash.startsWith("#/management/variable-costing"));
  await expectFigures(page);
  const opener = button(page, `✦ ${en["variableCosting.explain"]}`);
  const quotes = [variableCosting.operatingProfit, absorptionCosting.operatingProfit, difference];
  await interpretByMouse(page, writes, opener, { language: "en", quotes, teaching: true });
  const panel = interpretPanel(page, "en");
  for (const name of [en["variableCosting.variableTable"], en["variableCosting.absorptionTable"]]) {
    await expectClear(statement(page, name), panel, `MA-16 ${name}`);
  }
  await expectNoOverflow(page, "MA-16");
  await page.keyboard.press("Escape");
  await expectNarrow(page, "en");
  await speak(page, "zh");
  try {
    await expectNarrow(page, "zh");
  } finally {
    await speak(page, "en");
  }
}
