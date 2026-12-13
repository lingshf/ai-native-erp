// FAMA-55 (D1192 AC 8) FA-28, the asset group impairment step of the financial-accounting walk
// (zh, red), by keyboard alone: "打开 FA-28" in the companies list fills the sample and leaves no
// `sample` in the address; the summary shows recoverable amount 4,000,000.00, the shortfall
// 1,600,000.00 and goodwill's 600,000.00, the table the assets' 257,142.86, 100,000.00 and
// 642,857.14 with "到限" on the capped one; ✦ opened by Enter quotes the figures with the table
// clear of the panel (rule 28) and Esc returns focus to ✦. At 390 px with case 13 (five assets
// of 999,999,999.99), in Chinese (red) and in English (green), the table scrolls inside its frame,
// nothing overflows and no amount is broken across lines. Nothing is written.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import {
  type AssetGroupImpairmentSampleInputs,
  fa28AssetGroupImpairment,
  fa28Contrasts,
} from "@erp/core/textbook";
import { assetGroupImpairmentEn as en } from "../../../web/src/asset-group-impairment/asset-group-impairment-labels-en.ts";
import { assetGroupImpairmentZh as zh } from "../../../web/src/asset-group-impairment/asset-group-impairment-labels.ts";
import { expectFrameClear, expectNoOverflow, expectTableContained } from "./ai-interpret-layout.ts";
import { type Theme, visible } from "./business-events-gui.ts";
import { interpretStatements, openFromList } from "./textbook-walkthrough-keys.ts";
import { brokenWords } from "./textbook-walkthrough-layout.ts";
import { expectTheme, money, type WriteGuard } from "./textbook-walkthrough.ts";

type Text = typeof zh | typeof en;
const { expected } = fa28AssetGroupImpairment;
const table = (page: Page) => page.locator(".agi-table");

/** The summary's figure under `label`. */
const summaryFigure = (page: Page, label: string) =>
  page
    .locator(".agi-summary > div")
    .filter({ has: page.getByRole("term").getByText(label, { exact: true }) })
    .locator("dd");

/** The sample's summary, each asset's loss and the capped asset's "到限", as shown. */
async function expectSample(page: Page, t: Text) {
  const recoverable = summaryFigure(page, t["agi.recoverable"]);
  await visible(recoverable);
  assert.match(
    (await recoverable.textContent()) ?? "",
    new RegExp(`^${money(expected.recoverable)}`, "u"),
  );
  for (const [label, value] of [
    [t["agi.loss"], expected.loss],
    [t["agi.goodwillLoss"], expected.goodwillLoss],
  ] as const)
    assert.equal(await summaryFigure(page, label).textContent(), money(value), `FA-28 ${label}`);
  const rows = table(page).locator("tbody tr");
  const losses = await rows.evaluateAll((all) => all.map((row) => row.children[3]?.textContent));
  assert.deepEqual(losses, expected.losses.map(money), "FA-28 asset losses");
  const limits = await table(page).locator("td.agi-limit").allTextContents();
  assert.ok(limits.includes(t["agi.capped"]), `FA-28: an asset marked ${t["agi.capped"]}`);
}

/** With the panel open, the allocation table ends at the panel (rule 28). */
const keepsTableClear = (page: Page) => async (panel: Locator) => {
  const frame = page.locator(".agi .grid-wrap");
  await expectFrameClear(frame, panel, { name: "FA-28 allocation", cells: ".num" });
  await expectNoOverflow(page, "FA-28");
};

/** Fills the inputs; k first, so that the asset fields exist. */
async function fill(page: Page, input: AssetGroupImpairmentSampleInputs) {
  const { assets, ...group } = input;
  await page.locator("#agi-count").fill(String(assets.length));
  for (const [field, value] of Object.entries(group))
    await page.locator(`#agi-${field}`).fill(value ?? "");
  for (const [at, asset] of assets.entries())
    for (const [field, value] of Object.entries(asset))
      await page.locator(`#agi-assets-${at}-${field}`).fill(value ?? "");
}

/** At 390 px in the page's language with case 13: no break, no overflow. */
async function expectNarrow(page: Page, language: "zh" | "en") {
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 390, height: 844 });
  try {
    await fill(page, fa28Contrasts.widest.inputs);
    await visible(table(page).locator("tbody tr").nth(4));
    await expectTableContained(page, table(page), `FA-28 ${language}`);
    const layout = await brokenWords(page, ".agi-table");
    assert.equal(layout.tables, 1, `FA-28 ${language}: the allocation table`);
    assert.deepEqual(layout.broken, [], `FA-28 ${language}: amounts kept on one line`);
    await expectNoOverflow(page, `FA-28 ${language} at 390 px`);
  } finally {
    if (viewport) await page.setViewportSize(viewport);
  }
}

/** Switches the shell's language and theme with its own selects, then reloads FA-28. */
async function dress(page: Page, language: "zh" | "en", theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = { zh, en }[language];
  await visible(page.getByRole("heading", { name: t["agi.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await page.getByRole("button", { name: t["agi.sample"], exact: true }).click();
  await expectSample(page, t);
}

/** FA-28 from the list of `host`: the sample, ✦ with the table clear, 390 px in zh and en. */
export async function walkFa28(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  await openFromList(page, { address, host }, "FA-28", `#/asset-group-impairment?company=${host}`);
  await expectSample(page, zh);
  const quotes = [expected.recoverable, expected.loss, expected.goodwillLoss];
  await interpretStatements(page, guard, "FA-28", quotes, zh["agi.explain"], keepsTableClear(page));
  await expectNarrow(page, "zh");
  await dress(page, "en", "green");
  try {
    await expectNarrow(page, "en");
  } finally {
    await dress(page, "zh", "red");
  }
}
