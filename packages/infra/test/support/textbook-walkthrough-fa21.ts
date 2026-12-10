// FAMA-41 (D1103 AC6, AC7) FA-21, the revenue recognition step of the financial-accounting walk
// (zh, red, keyboard only): "打开 FA-21" in the companies list fills the sample, the page shows the
// 12,916.66 gap with assumption S beside it, and ✦ quotes that gap. At 390 px, in Chinese and in
// English, the page does not overflow and no amount or header word is broken across lines.
// Nothing is written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { fa21RevenueRecognition as fa21 } from "@erp/core/textbook";
import { revenueRecognitionZh as zh } from "../../../web/src/revenue/revenue-recognition-labels.ts";
import { revenueRecognitionEn as en } from "../../../web/src/revenue/revenue-recognition-labels-en.ts";
import { expectNoOverflow } from "./ai-interpret-layout.ts";
import { visible } from "./business-events-gui.ts";
import { interpretStatements, openFromList } from "./textbook-walkthrough-keys.ts";
import { money, type WriteGuard } from "./textbook-walkthrough.ts";

const { expected } = fa21;
const gapSection = (page: Page) => page.locator(".revenue-gap");

/** The gap formula's figures and assumption S under them. */
async function expectFigures(page: Page, t: typeof zh | typeof en) {
  const gap = gapSection(page);
  await visible(gap);
  const shown = (await gap.textContent()) ?? "";
  assert.ok(shown.includes(money(expected.gap)), `FA-21 gap ${money(expected.gap)}`);
  assert.ok(shown.includes(money(expected.recognisedTotal)), "FA-21 recognised total");
  assert.ok(shown.includes(t["revenue.assumption"]), "FA-21 assumption S");
}

/** Amount cells and header words whose boxes span more than one line (as the FA-20 step). */
const brokenWords = (page: Page) =>
  page.locator(".revenue-table, .revenue-gap .num-line").evaluateAll((boxes) => {
    const broken: string[] = [];
    for (const box of boxes.flatMap((b) =>
      b.matches("table") ? [...b.querySelectorAll("thead th, td.num")] : [b],
    )) {
      const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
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
    return { boxes: boxes.length, broken };
  });

/** At 390 px in one language: no overflow and no amount or header word broken. */
async function expectNarrow(page: Page, language: "zh" | "en") {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 });
  try {
    await expectNoOverflow(page, `FA-21 ${language}`);
    const layout = await brokenWords(page);
    assert.equal(layout.boxes, 2, `FA-21 ${language}: allocation table and gap formula`);
    assert.deepEqual(layout.broken, [], `FA-21 ${language}: words kept on one line`);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/**
 * runCase's init script sets the preferences on every load, so the language rides on the query
 * (as the FA-20 step): a load of `/?language=en#…` reads the sample afresh in English.
 */
const speakFromQuery = (page: Page) =>
  page.addInitScript(() => {
    const asked = new URLSearchParams(location.search).get("language");
    if (!asked) return;
    const key = "erp.workspace.preferences.v1";
    const preferences = JSON.parse(localStorage.getItem(key) ?? "{}");
    localStorage.setItem(key, JSON.stringify({ ...preferences, language: asked }));
  });
async function speak(page: Page, address: string, link: string, language: "zh" | "en") {
  await page.goto(`${address}/?language=${language}${link}&sample=FA-21`);
  const t = { zh, en }[language];
  await visible(page.getByRole("heading", { name: t["revenue.title"], exact: true }));
  await expectFigures(page, t);
}

/** FA-21 from the list of `host`, the company the student has open: the figures, ✦, 390 px. */
export async function walkFa21(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  const link = `#/revenue-recognition?company=${host}`;
  await openFromList(page, { address, host }, "FA-21", link);
  await expectFigures(page, zh);
  await interpretStatements(page, guard, "FA-21", [expected.gap], `✦ ${zh["revenue.explain"]}`);
  await expectNarrow(page, "zh");
  await speakFromQuery(page);
  await speak(page, address, link, "en");
  try {
    await expectNarrow(page, "en");
  } finally {
    await speak(page, address, link, "zh");
  }
}
