// FAMA-80 (D1316): MA-36's page as the GUI tests read it — its fields, the growth-capacity table's
// three rows, the method and gap sentences and the whole-set rule's text, each percentage written
// by `money()` (D1228) — shared by the teaching-sample E2E (textbook-sample-ma36-gui) and the MA
// walk (textbook-walkthrough-ma36).
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import {
  sustainableGrowthClaimFigures,
  sustainableGrowthClaimInputs,
  sustainableGrowthClaimText,
  sustainableGrowthRows,
} from "@erp/core/contracts/sustainable-growth";
import type { SustainableGrowthContrast, SustainableGrowthSampleInputs } from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { sustainableGrowthEn as en } from "../../../web/src/sustainable-growth/sustainable-growth-labels-en.ts";
import { sustainableGrowthZh as zh } from "../../../web/src/sustainable-growth/sustainable-growth-labels.ts";
import { button, visible } from "./business-events-gui.ts";
import { activate, isFocused, tabTo } from "./textbook-walkthrough-keys.ts";
import { interpretPanel, money, type WriteGuard } from "./textbook-walkthrough.ts";

export const sgTexts = { zh, en } as const;
export type Ma36Field = keyof SustainableGrowthSampleInputs;

export const field = (page: Page, name: Ma36Field) => page.locator(`#sg-${name}`);
/** ✦, named by its aria-label. */
export const opener = (page: Page, language: Language) =>
  button(page, sgTexts[language]["sg.explain"]);
/** The sample button, which refills all five inputs. */
export const sampleButton = (page: Page, language: Language) =>
  page.getByRole("button", { name: sgTexts[language]["sg.sample"], exact: true });

/** The one result table, named "增长能力" / its English label. */
export const capacityTable = (page: Page, language: Language) =>
  page.getByRole("table", { name: sgTexts[language]["sg.capacity"], exact: true });

/** Types the given inputs in Tab order. */
export async function fillMa36(page: Page, inputs: Partial<SustainableGrowthSampleInputs>) {
  for (const [name, value] of Object.entries(inputs))
    await field(page, name as Ma36Field).fill(value);
}

/** The five inputs read back from the page. */
export async function expectMa36Inputs(
  page: Page,
  inputs: SustainableGrowthSampleInputs,
  at: string,
) {
  for (const [name, value] of Object.entries(inputs))
    assert.equal(await field(page, name as Ma36Field).inputValue(), value, `${at}: ${name}`);
}

/** The method sentence, then the gap sentence, percentages by `money()`. */
export function claimSentences(
  language: Language,
  { inputs, expected }: SustainableGrowthContrast,
) {
  const figures = sustainableGrowthClaimFigures(
    expected,
    sustainableGrowthClaimInputs(inputs),
    money,
  );
  return sustainableGrowthClaimText(language, expected.claims, figures);
}

/** The table shows exactly the case's three rates, and the sentences are its two. */
export async function expectGrowth(
  page: Page,
  language: Language,
  growth: SustainableGrowthContrast,
  at: string,
) {
  const table = capacityTable(page, language);
  await visible(table);
  const cells = await table.locator("td.num").allTextContents();
  const rates = sustainableGrowthRows.map((row) => money(growth.expected[row]));
  assert.deepEqual(cells, rates, `${at}: ${sgTexts[language]["sg.capacity"]}`);
  const claims = await page.locator(".sg-claim").allTextContents();
  assert.deepEqual(claims, claimSentences(language, growth), `${at}: the claims`);
}

/** ✦'s blocked reason naming `name`: the first marked field (`fix`) or the first empty one. */
export function fieldReason(language: Language, kind: "fix" | "missing", name: Ma36Field) {
  const t = sgTexts[language];
  const text = t[kind === "fix" ? "sg.fixField" : "sg.missingField"];
  return text.replace("{field}", t[`sg.${name}`]);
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
  await visible(page.locator("p.sg-note").getByText(reason, { exact: true }));
  assert.equal(await capacityTable(page, language).count(), 0, `${at}: no result`);
}

/** f: no result table, only the rule's text, and ✦ blocked as out of the page's scope. */
export async function expectRuleBreak(page: Page, language: Language, at: string) {
  const t = sgTexts[language];
  await visible(page.locator("ul.sg-rules li").first());
  const rules = await page.locator("ul.sg-rules li").allTextContents();
  assert.deepEqual(rules, [t["sg.rule.retained_roe_not_below_one"]], `${at}: the rule`);
  assert.equal(await page.locator(".sg-claim").count(), 0, `${at}: no claims`);
  await expectBlockedReason(page, language, t["sg.outOfScope"], at);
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
