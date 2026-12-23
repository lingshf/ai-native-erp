// FAMA-90 (D1340): FA-44's page as the GUI tests read it — the nine inputs, the outcomes and
// transaction price tables, the two claim sentences, the rounding footnote and the whole-set rules'
// text — shared by the teaching-sample E2E (textbook-sample-fa44-gui) and the FA walk
// (textbook-walkthrough-fa44).
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import { vi } from "vitest";
import type {
  VariableConsiderationMethod,
  VariableConsiderationNumberField,
  VariableConsiderationRuleCode,
} from "@erp/core/contracts/variable-consideration";
import type {
  VariableConsiderationContrast,
  VariableConsiderationSampleInputs,
} from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { variableConsiderationEn as en } from "../../../web/src/variable-consideration/variable-consideration-labels-en.ts";
import { variableConsiderationZh as zh } from "../../../web/src/variable-consideration/variable-consideration-labels.ts";
import { button, visible } from "./business-events-gui.ts";
import {
  claimSentences,
  TABLES,
  type TableKey,
  tableCells,
} from "./variable-consideration-gui-cells.ts";
import { activate, isFocused, tabTo } from "./textbook-walkthrough-keys.ts";
import { interpretPanel, type WriteGuard } from "./textbook-walkthrough.ts";

export const vcTexts = { zh, en } as const;

export const field = (page: Page, name: VariableConsiderationNumberField) =>
  page.locator(`#vc-${name}`);
/** The method's native select. */
export const methodSelect = (page: Page) => page.locator("#vc-method");
/** ✦, named by its aria-label. */
export const opener = (page: Page, language: Language) =>
  button(page, vcTexts[language]["vc.explain"]);
/** The sample button, which refills all nine inputs. */
export const sampleButton = (page: Page, language: Language) =>
  page.getByRole("button", { name: vcTexts[language]["vc.sample"], exact: true });
export const table = (page: Page, language: Language, key: TableKey) =>
  page.getByRole("table", { name: vcTexts[language][key], exact: true });
/** The first result table, the outcomes. */
export const firstTable = (page: Page, language: Language) => table(page, language, "vc.outcomes");
/** The result tables, as the 390 px layout reads them. */
export const RESULT_TABLES = ".vc-table";

/** The method by keyboard: Tab to the select, then an arrow key to the other option. */
export async function chooseMethod(page: Page, method: VariableConsiderationMethod) {
  const select = methodSelect(page);
  if ((await select.inputValue()) === method) return;
  await tabTo(page, select);
  await page.keyboard.press(method === "mostLikely" ? "ArrowDown" : "ArrowUp");
  await vi.waitFor(async () => assert.equal(await select.inputValue(), method, "the method"));
}

/** Sets the values given, in Tab order; a method is chosen by keyboard first. */
export async function fillFa44(
  page: Page,
  { method, ...values }: Partial<VariableConsiderationSampleInputs>,
) {
  if (method) await chooseMethod(page, method);
  for (const [name, value] of Object.entries(values))
    await field(page, name as VariableConsiderationNumberField).fill(value);
}

/** The method and the eight values read back from the page. */
export async function expectFa44Inputs(
  page: Page,
  { method, ...values }: VariableConsiderationSampleInputs,
  at: string,
) {
  assert.equal(await methodSelect(page).inputValue(), method, `${at}: the method`);
  for (const [name, value] of Object.entries(values)) {
    const shown = await field(page, name as VariableConsiderationNumberField).inputValue();
    assert.equal(shown, value, `${at}: ${name}`);
  }
}

/** The page shows both tables with the case's figures, its two claims, the footnote, no rule. */
export async function expectVariableConsideration(
  page: Page,
  language: Language,
  contrast: VariableConsiderationContrast,
  at: string,
) {
  const t = vcTexts[language];
  await visible(firstTable(page, language));
  assert.equal(await page.locator(RESULT_TABLES).count(), TABLES.length, `${at}: the tables`);
  const expected = tableCells(contrast);
  for (const [index, key] of TABLES.entries()) {
    const cells = await table(page, language, key).locator("tbody td.num").allTextContents();
    assert.deepEqual(cells, expected[index], `${at}: ${t[key]}`);
  }
  const claims = await page.locator(".vc-claim").allTextContents();
  assert.deepEqual(claims, claimSentences(language, contrast), `${at}: the claims`);
  await visible(page.locator("p.vc-note").getByText(t["vc.rounding"], { exact: true }));
  assert.equal(await page.locator("ul.vc-rules").count(), 0, `${at}: no rule`);
}

/** ✦'s blocked reason naming `name`: the first marked field (`fix`) or the first empty one. */
export function fieldReason(
  language: Language,
  kind: "fix" | "missing",
  name: VariableConsiderationNumberField,
) {
  const t = vcTexts[language];
  const text = t[kind === "fix" ? "vc.fixField" : "vc.missingField"];
  return text.replace("{field}", t[`vc.${name}`]);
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
  await visible(page.locator(".vc-results > p.vc-note").getByText(reason, { exact: true }));
  assert.equal(await page.locator(RESULT_TABLES).count(), 0, `${at}: no result`);
}

/** A whole-set rule broken: only its text, no claim, and ✦ blocked as out of the page's scope. */
export async function expectRuleBreak(
  page: Page,
  language: Language,
  code: VariableConsiderationRuleCode,
  at: string,
) {
  const t = vcTexts[language];
  await visible(page.locator("ul.vc-rules li").first());
  const rules = await page.locator("ul.vc-rules li").allTextContents();
  assert.deepEqual(rules, [t[`vc.rule.${code}`]], `${at}: the rule`);
  assert.equal(await page.locator(".vc-claim").count(), 0, `${at}: no claim`);
  await expectBlockedReason(page, language, t["vc.outOfScope"], at);
}

/**
 * D1343 宽度: at 390 px no table scrolls sideways inside its frame, except that with an extreme
 * input (`outcomesMayScroll`, w) the outcomes table may, in a frame that scrolls (.scroll-hint).
 */
export async function expectTableFrames(page: Page, at: string, outcomesMayScroll: boolean) {
  const frames = await page.locator(RESULT_TABLES).evaluateAll((tables) =>
    tables.map((element) => {
      const wrap = element.closest(".grid-wrap") as HTMLElement;
      return {
        table: element.getAttribute("aria-label"),
        outcomes: element.classList.contains("vc-outcomes"),
        scrollHint: wrap.classList.contains("scroll-hint"),
        overflowX: getComputedStyle(wrap).overflowX,
        scroll: wrap.scrollWidth,
        client: wrap.clientWidth,
      };
    }),
  );
  assert.equal(frames.length, TABLES.length, `${at}: the two table frames`);
  for (const { outcomes, scrollHint, overflowX, ...frame } of frames) {
    if (outcomes && outcomesMayScroll) {
      const scrolls = scrollHint && ["auto", "scroll"].includes(overflowX);
      assert.ok(scrolls, `${at}: outcomes frame ${overflowX}, scroll-hint ${scrollHint}`);
    } else {
      assert.ok(frame.scroll <= frame.client, `${at}: a table scrolls ${JSON.stringify(frame)}`);
    }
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
