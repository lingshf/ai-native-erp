// FAMA-85 (D1327): MA-39's page as the GUI tests read it — its fields, the year table and the
// financing-cost table, the method and two claim sentences and the whole-set rules' text, each
// amount written by `money()` (D1228) — shared by the teaching-sample E2E
// (textbook-sample-ma39-gui) and the MA walk (textbook-walkthrough-ma39).
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import {
  convertibleBondClaimFigures,
  convertibleBondClaimText,
} from "@erp/core/contracts/convertible-bond";
import type {
  ConvertibleBondContrast,
  ConvertibleBondSampleInputs,
  ConvertibleBondSampleYear,
} from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { convertibleBondEn as en } from "../../../web/src/convertible-bond/convertible-bond-labels-en.ts";
import { convertibleBondZh as zh } from "../../../web/src/convertible-bond/convertible-bond-labels.ts";
import { button, visible } from "./business-events-gui.ts";
import { activate, isFocused, tabTo } from "./textbook-walkthrough-keys.ts";
import { interpretPanel, money, type WriteGuard } from "./textbook-walkthrough.ts";

export const cvbTexts = { zh, en } as const;
export type Ma39Field = keyof ConvertibleBondSampleInputs;

export const field = (page: Page, name: Ma39Field) => page.locator(`#cvb-${name}`);
/** ✦, named by its aria-label. */
export const opener = (page: Page, language: Language) =>
  button(page, cvbTexts[language]["cvb.explain"]);
/** The sample button, which refills all twelve inputs. */
export const sampleButton = (page: Page, language: Language) =>
  page.getByRole("button", { name: cvbTexts[language]["cvb.sample"], exact: true });

/** The year table, named "各年末价值" / its English label. */
export const yearTable = (page: Page, language: Language) =>
  page.getByRole("table", { name: cvbTexts[language]["cvb.years"], exact: true });
/** The financing-cost table, named "筹资成本" / its English label. */
export const costTable = (page: Page, language: Language) =>
  page.getByRole("table", { name: cvbTexts[language]["cvb.financing"], exact: true });

/** Types the given inputs in Tab order. */
export async function fillMa39(page: Page, inputs: Partial<ConvertibleBondSampleInputs>) {
  for (const [name, value] of Object.entries(inputs))
    await field(page, name as Ma39Field).fill(value);
}

/** The twelve inputs read back from the page. */
export async function expectMa39Inputs(
  page: Page,
  inputs: ConvertibleBondSampleInputs,
  at: string,
) {
  for (const [name, value] of Object.entries(inputs))
    assert.equal(await field(page, name as Ma39Field).inputValue(), value, `${at}: ${name}`);
}

/** The method sentence, then the conversion and range sentences, amounts by `money()`. */
export function claimSentences(language: Language, { inputs, expected }: ConvertibleBondContrast) {
  const figures = convertibleBondClaimFigures(expected, inputs, money);
  return convertibleBondClaimText(language, expected.claims, figures);
}

/** The year rows as the page shows them: the year, then three amounts. */
const shownYears = (years: readonly ConvertibleBondSampleYear[]) =>
  years.map(([year, ...values]) => [String(year), ...values.map(money)]);

/** Every row of the year table, by its row header and three cells. */
async function readYears(table: Locator) {
  return table
    .locator("tbody tr")
    .evaluateAll((rows) =>
      rows.map((row) => [...row.querySelectorAll("th, td")].map((cell) => cell.textContent ?? "")),
    );
}

/**
 * The year table runs from year 0 to the call year — every row given by `years`, else only the
 * call year's row checked against the case's three call-year values — the cost table shows its
 * four figures, and the sentences are the case's three.
 */
export async function expectResult(
  page: Page,
  language: Language,
  { contrast, years }: { contrast: ConvertibleBondContrast; years?: ConvertibleBondSampleYear[] },
  at: string,
) {
  const t = cvbTexts[language];
  const { inputs, expected } = contrast;
  await visible(yearTable(page, language));
  const rows = await readYears(yearTable(page, language));
  assert.equal(rows.length, Number(inputs.callYear) + 1, `${at}: ${t["cvb.years"]} rows`);
  const last: ConvertibleBondSampleYear = [
    Number(inputs.callYear),
    expected.straightValueAtCall,
    expected.conversionValueAtCall,
    expected.floorValueAtCall,
  ];
  if (years) assert.deepEqual(rows, shownYears(years), `${at}: ${t["cvb.years"]}`);
  else assert.deepEqual(rows.at(-1), shownYears([last])[0], `${at}: ${t["cvb.years"]}`);
  const cells = await costTable(page, language).locator("td.num").allTextContents();
  const { coupon, investorReceives, preTaxCost, preTaxEquityCost } = expected;
  const figures = [money(coupon), money(investorReceives), preTaxCost, preTaxEquityCost];
  assert.deepEqual(cells, figures, `${at}: ${t["cvb.financing"]}`);
  const claims = await page.locator(".cvb-claim").allTextContents();
  assert.deepEqual(claims, claimSentences(language, contrast), `${at}: the claims`);
}

/** ✦'s blocked reason naming `name`: the first marked field (`fix`) or the first empty one. */
export function fieldReason(language: Language, kind: "fix" | "missing", name: Ma39Field) {
  const t = cvbTexts[language];
  const text = t[kind === "fix" ? "cvb.fixField" : "cvb.missingField"];
  return text.replace("{field}", t[`cvb.${name}`]);
}

/** ✦ blocked for `reason`: its title and the page's note both say it; no result is shown. */
export async function expectBlockedReason(
  page: Page,
  language: Language,
  reason: string,
  at: string,
) {
  const star = opener(page, language);
  assert.equal(await star.getAttribute("aria-disabled"), "true", `${at}: ✦ aria-disabled`);
  assert.equal(await star.getAttribute("title"), reason, `${at}: ✦ title`);
  await visible(page.locator("p.cvb-note").getByText(reason, { exact: true }));
  assert.equal(await yearTable(page, language).count(), 0, `${at}: no year table`);
  assert.equal(await costTable(page, language).count(), 0, `${at}: no cost table`);
}

/** A whole-set rule: no result, only `code`'s text, and ✦ blocked as out of the page's scope. */
export async function expectRuleBreak(
  page: Page,
  language: Language,
  code: "call_after_term" | "range_empty" | "irr_not_positive" | "irr_out_of_range",
  at: string,
) {
  const t = cvbTexts[language];
  await visible(page.locator("ul.cvb-rules li").first());
  const rules = await page.locator("ul.cvb-rules li").allTextContents();
  assert.deepEqual(rules, [t[`cvb.rule.${code}`]], `${at}: the rule`);
  assert.equal(await page.locator(".cvb-claim").count(), 0, `${at}: no claims`);
  await expectBlockedReason(page, language, t["cvb.outOfScope"], at);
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
