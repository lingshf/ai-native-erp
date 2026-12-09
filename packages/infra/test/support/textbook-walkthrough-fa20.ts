// FAMA-38 (D1086 AC7) FA-20, the depreciation methods step of the financial-accounting walk (zh,
// red, keyboard only): "打开 FA-20" in the companies list fills the sample, the page shows double
// declining's year 1 40,000.00 and the even share 8,800.00 from year 4, and ✦ quotes the
// depreciable amount 96,000.00 without covering any table's numbers (PANEL-01). At 390 px, in
// Chinese and in English, the page does not overflow, the comparison and the detail scroll inside
// their own frames with the year column held in view, and no amount or header word is broken
// across lines. Nothing is written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { fa20FixedAssetDepreciation as fa20 } from "@erp/core/textbook";
import { fixedAssetDepreciationZh as zh } from "../../../web/src/fixed-assets/fixed-asset-depreciation-labels.ts";
import { fixedAssetDepreciationEn as en } from "../../../web/src/fixed-assets/fixed-asset-depreciation-labels-en.ts";
import { expectClear, expectFrameClear, expectNoOverflow } from "./ai-interpret-layout.ts";
import { visible } from "./business-events-gui.ts";
import { interpretStatements, openFromList } from "./textbook-walkthrough-keys.ts";
import { expectNarrowSticky } from "./textbook-walkthrough-narrow.ts";
import { money, type WriteGuard } from "./textbook-walkthrough.ts";

const { expected, schedules } = fa20;
const table = (page: Page, name: string) => page.getByRole("table", { name, exact: true });
const comparison = 'section[aria-labelledby="depreciation-comparison"] .grid-wrap';
const detail = 'section[aria-labelledby="depreciation-detail"] .grid-wrap';
const detailName = zh["depreciation.detailTable"].replace(
  "{method}",
  zh["depreciation.method.doubleDeclining"],
);

/** Double declining's year 1 and the even share of years 4 and 5 in the detail table. */
async function expectFigures(page: Page) {
  const rows = table(page, detailName).locator("tbody tr");
  assert.equal(await rows.count(), expected.scheduleRows);
  const [first, , , fourth] = schedules.doubleDeclining;
  assert.equal(first?.depreciation, "40000.00");
  assert.equal(fourth?.depreciation, "8800.00");
  // The depreciation column, the second cell: year 1's accumulated depreciation is 40,000.00 too.
  const shown = (row: number) => rows.nth(row).getByRole("cell").nth(1);
  await visible(shown(0));
  assert.equal(await shown(0).textContent(), money(first.depreciation));
  assert.equal(await shown(3).textContent(), money(fourth.depreciation));
}

/**
 * Amount cells and header words whose boxes span more than one line: a Range over each run of
 * non-Han characters, its client rects' tops compared (as costing-gl-check-gui.ts).
 */
const brokenWords = (page: Page) =>
  page.locator(".depreciation-table").evaluateAll((tables) => {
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

/**
 * runCase's init script sets the preferences on every load, so the language rides on the query
 * instead: a load of `/?language=en#…` reads the sample afresh in English, other loads are untouched.
 */
async function speakFromQuery(page: Page) {
  await page.addInitScript(() => {
    const language = new URLSearchParams(location.search).get("language");
    if (!language) return;
    const key = "erp.workspace.preferences.v1";
    const preferences = JSON.parse(localStorage.getItem(key) ?? "{}");
    localStorage.setItem(key, JSON.stringify({ ...preferences, language }));
  });
}
const speak = async (page: Page, address: string, link: string, language: "zh" | "en") => {
  await page.goto(`${address}/?language=${language}${link}&sample=FA-20`);
  await page.locator(".depreciation-table").first().waitFor();
  const title = { zh, en }[language]["depreciation.title"];
  await visible(page.getByRole("heading", { name: title, exact: true }));
};
/** At 390 px in one language: both tables scroll in frame and no amount or header word breaks. */
async function expectNarrow(page: Page, language: "zh" | "en") {
  await expectNarrowSticky(page, comparison);
  await expectNarrowSticky(page, detail);
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 });
  try {
    const layout = await brokenWords(page);
    assert.equal(layout.tables, 3, `FA-20 ${language}: comparison, detail and entry`);
    assert.deepEqual(layout.broken, [], `FA-20 ${language}: words kept on one line`);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** FA-20 from the list of `host`, the company the student has open: the figures, ✦, 390 px. */
export async function walkFa20(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  const link = `#/fixed-asset-depreciation?company=${host}`;
  await openFromList(page, { address, host }, "FA-20", link);
  await expectFigures(page);
  // PANEL-01 acceptance 1: with ✦ open at 1440 px the numbers of every table end left of the panel;
  // the detail scrolls in its frame, so it is judged scrolled to the far right (D947).
  await interpretStatements(
    page,
    guard,
    "FA-20",
    [expected.depreciableAmount],
    `✦ ${zh["depreciation.explain"]}`,
    async (panel) => {
      const frame = page.locator(detail);
      await expectFrameClear(frame, panel, { name: `FA-20 ${detailName}` });
      await frame.evaluate((element) => {
        element.scrollLeft = 0;
      });
      const name = zh["depreciation.comparisonTable"];
      await expectClear(table(page, name), panel, `FA-20 ${name}`);
      await expectNoOverflow(page, "FA-20");
    },
  );
  await expectNarrow(page, "zh");
  await speakFromQuery(page);
  await speak(page, address, link, "en");
  try {
    await expectNarrow(page, "en");
  } finally {
    await speak(page, address, link, "zh");
  }
}
