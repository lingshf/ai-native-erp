// FAMA-78 (D1312): MA-35's page as the GUI tests read it — its fields, the three result tables'
// eleven rows, the claim and detail sentences and the whole-set rule's text, each amount written
// by `money()` (D1228) and the hedge ratio and probability as shown — shared by the
// teaching-sample E2E (textbook-sample-ma35-gui) and the MA walk (textbook-walkthrough-ma35).
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import {
  optionValuationClaimFigures,
  optionValuationClaimInputs,
  optionValuationClaimText,
} from "@erp/core/contracts/option-valuation";
import type { OptionValuationContrast, OptionValuationSampleInputs } from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { optionValuationEn as en } from "../../../web/src/option-valuation/option-valuation-labels-en.ts";
import { optionValuationZh as zh } from "../../../web/src/option-valuation/option-valuation-labels.ts";
import { button, visible } from "./business-events-gui.ts";
import { activate, isFocused, tabTo } from "./textbook-walkthrough-keys.ts";
import { interpretPanel, money, type WriteGuard } from "./textbook-walkthrough.ts";

export const ovTexts = { zh, en } as const;
export type Ma35Field = keyof OptionValuationSampleInputs;
type Expected = OptionValuationContrast["expected"];

export const field = (page: Page, name: Ma35Field) => page.locator(`#ov-${name}`);
/** ✦, named by its aria-label. */
export const opener = (page: Page, language: Language) =>
  button(page, ovTexts[language]["ov.explain"]);

/** The three tables by their names, each with its rows in the task book's order. */
const tables = {
  "ov.payoffs": ["upPrice", "downPrice", "upPayoff", "downPayoff"],
  "ov.replication": ["hedgeRatio", "borrowing", "callValue"],
  "ov.riskNeutral": ["upProbability", "putValue", "intrinsicValue", "timeValue"],
} as const satisfies Record<string, readonly (keyof Expected)[]>;
type TableKey = keyof typeof tables;

const table = (page: Page, language: Language, key: TableKey) =>
  page.getByRole("table", { name: ovTexts[language][key], exact: true });
export const payoffsTable = (page: Page, language: Language) => table(page, language, "ov.payoffs");

/** The four-place hedge ratio and probability are shown as they are; amounts by `money()`. */
const ratios: readonly (keyof Expected)[] = ["hedgeRatio", "upProbability"];
const shown = (expected: Expected, row: keyof Expected) => {
  const value = String(expected[row]);
  return ratios.includes(row) ? value : money(value);
};

/** Types the given inputs in Tab order. */
export async function fillMa35(page: Page, inputs: Partial<OptionValuationSampleInputs>) {
  for (const [name, value] of Object.entries(inputs))
    await field(page, name as Ma35Field).fill(value);
}

/** The five inputs read back from the page. */
export async function expectMa35Inputs(
  page: Page,
  inputs: OptionValuationSampleInputs,
  at: string,
) {
  for (const [name, value] of Object.entries(inputs))
    assert.equal(await field(page, name as Ma35Field).inputValue(), value, `${at}: ${name}`);
}

/** The moneyness and time-value sentences, then the detail sentence, amounts by `money()`. */
export function claimSentences(language: Language, { inputs, expected }: OptionValuationContrast) {
  const figures = optionValuationClaimFigures(expected, optionValuationClaimInputs(inputs), money);
  return optionValuationClaimText(language, expected.claims, figures);
}

/** The three tables show exactly the case's eleven figures, and the sentences are its three. */
export async function expectValuation(
  page: Page,
  language: Language,
  valuation: OptionValuationContrast,
  at: string,
) {
  await visible(payoffsTable(page, language));
  for (const [key, rows] of Object.entries(tables) as [TableKey, readonly (keyof Expected)[]][]) {
    const cells = await table(page, language, key).locator("td.num").allTextContents();
    const figures = rows.map((row) => shown(valuation.expected, row));
    assert.deepEqual(cells, figures, `${at}: ${ovTexts[language][key]}`);
  }
  const claims = await page.locator(".ov-claim").allTextContents();
  assert.deepEqual(claims, claimSentences(language, valuation), `${at}: the claims`);
}

/** ✦'s blocked reason naming `name`: the first marked field (`fix`) or the first empty one. */
export function fieldReason(language: Language, kind: "fix" | "missing", name: Ma35Field) {
  const t = ovTexts[language];
  const text = t[kind === "fix" ? "ov.fixField" : "ov.missingField"];
  return text.replace("{field}", t[`ov.${name}`]);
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
  await visible(page.locator("p.ov-note").getByText(reason, { exact: true }));
  assert.equal(await payoffsTable(page, language).count(), 0, `${at}: no result`);
}

/** x: no result tables, only the rule's text, and ✦ blocked as out of the page's scope. */
export async function expectRuleBreak(page: Page, language: Language, at: string) {
  const t = ovTexts[language];
  await visible(page.locator("ul.ov-rules li").first());
  const rules = await page.locator("ul.ov-rules li").allTextContents();
  assert.deepEqual(rules, [t["ov.rule.rate_not_below_up_move"]], `${at}: the rule`);
  assert.equal(await page.locator(".ov-claim").count(), 0, `${at}: no claims`);
  await expectBlockedReason(page, language, t["ov.outOfScope"], at);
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
