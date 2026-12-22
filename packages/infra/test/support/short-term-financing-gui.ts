// FAMA-81 (D1319): MA-37's page as the GUI tests read it — its fields, the cost comparison's three
// rows, the method and financing sentences and the whole-set rule's text, each percentage written
// by `money()` (D1228) — shared by the teaching-sample E2E (textbook-sample-ma37-gui) and the MA
// walk (textbook-walkthrough-ma37).
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import {
  shortTermFinancingClaimFigures,
  shortTermFinancingClaimText,
  shortTermFinancingRows,
} from "@erp/core/contracts/short-term-financing";
import type {
  ShortTermFinancingContrast,
  ShortTermFinancingSampleInputs,
} from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { shortTermFinancingEn as en } from "../../../web/src/short-term-financing/short-term-financing-labels-en.ts";
import { shortTermFinancingZh as zh } from "../../../web/src/short-term-financing/short-term-financing-labels.ts";
import { button, visible } from "./business-events-gui.ts";
import { activate, isFocused, tabTo } from "./textbook-walkthrough-keys.ts";
import { interpretPanel, money, type WriteGuard } from "./textbook-walkthrough.ts";

export const stfTexts = { zh, en } as const;
export type Ma37Field = keyof ShortTermFinancingSampleInputs;

export const field = (page: Page, name: Ma37Field) => page.locator(`#stf-${name}`);
/** ✦, named by its aria-label. */
export const opener = (page: Page, language: Language) =>
  button(page, stfTexts[language]["stf.explain"]);
/** The sample button, which refills all five inputs. */
export const sampleButton = (page: Page, language: Language) =>
  page.getByRole("button", { name: stfTexts[language]["stf.sample"], exact: true });

/** The one result table, named "筹资成本比较" / its English label. */
export const comparisonTable = (page: Page, language: Language) =>
  page.getByRole("table", { name: stfTexts[language]["stf.comparison"], exact: true });

/** Types the given inputs in Tab order. */
export async function fillMa37(page: Page, inputs: Partial<ShortTermFinancingSampleInputs>) {
  for (const [name, value] of Object.entries(inputs))
    await field(page, name as Ma37Field).fill(value);
}

/** The five inputs read back from the page. */
export async function expectMa37Inputs(
  page: Page,
  inputs: ShortTermFinancingSampleInputs,
  at: string,
) {
  for (const [name, value] of Object.entries(inputs))
    assert.equal(await field(page, name as Ma37Field).inputValue(), value, `${at}: ${name}`);
}

/** The method sentence, then the financing sentence, percentages by `money()`. */
export function claimSentences(
  language: Language,
  { inputs, expected }: ShortTermFinancingContrast,
) {
  const figures = shortTermFinancingClaimFigures(expected, inputs, money);
  return shortTermFinancingClaimText(language, expected.claims, figures);
}

/** The table shows exactly the case's three figures, and the sentences are its two. */
export async function expectComparison(
  page: Page,
  language: Language,
  contrast: ShortTermFinancingContrast,
  at: string,
) {
  const table = comparisonTable(page, language);
  await visible(table);
  const cells = await table.locator("td.num").allTextContents();
  const figures = shortTermFinancingRows.map((row) => money(contrast.expected[row]));
  assert.deepEqual(cells, figures, `${at}: ${stfTexts[language]["stf.comparison"]}`);
  const claims = await page.locator(".stf-claim").allTextContents();
  assert.deepEqual(claims, claimSentences(language, contrast), `${at}: the claims`);
}

/** ✦'s blocked reason naming `name`: the first marked field (`fix`) or the first empty one. */
export function fieldReason(language: Language, kind: "fix" | "missing", name: Ma37Field) {
  const t = stfTexts[language];
  const text = t[kind === "fix" ? "stf.fixField" : "stf.missingField"];
  return text.replace("{field}", t[`stf.${name}`]);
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
  await visible(page.locator("p.stf-note").getByText(reason, { exact: true }));
  assert.equal(await comparisonTable(page, language).count(), 0, `${at}: no result`);
}

/** e: no result table, only the rule's text, and ✦ blocked as out of the page's scope. */
export async function expectRuleBreak(page: Page, language: Language, at: string) {
  const t = stfTexts[language];
  await visible(page.locator("ul.stf-rules li").first());
  const rules = await page.locator("ul.stf-rules li").allTextContents();
  assert.deepEqual(rules, [t["stf.rule.credit_not_after_discount"]], `${at}: the rule`);
  assert.equal(await page.locator(".stf-claim").count(), 0, `${at}: no claims`);
  await expectBlockedReason(page, language, t["stf.outOfScope"], at);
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
