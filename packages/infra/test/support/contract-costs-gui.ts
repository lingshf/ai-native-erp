// FAMA-96 (D1361): FA-47's page as the GUI tests read it — the eight inputs, the capitalisation
// and impairment test tables, the two claim sentences, the rounding footnote and the whole-set
// rule's text — shared by the teaching-sample E2E (textbook-sample-fa47-gui) and the FA walk
// (textbook-walkthrough-fa47).
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import type { ContractCostsField, ContractCostsRuleCode } from "@erp/core/contracts/contract-costs";
import type { ContractCostsContrast, ContractCostsSampleInputs } from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { contractCostsEn as en } from "../../../web/src/contract-costs/contract-costs-labels-en.ts";
import { contractCostsZh as zh } from "../../../web/src/contract-costs/contract-costs-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { button, visible } from "./business-events-gui.ts";
import {
  claimSentences,
  ROWS,
  TABLES,
  type TableKey,
  tableCells,
} from "./contract-costs-gui-cells.ts";
import { activate, isFocused, tabTo } from "./textbook-walkthrough-keys.ts";
import { interpretPanel, type WriteGuard } from "./textbook-walkthrough.ts";

export const ccsTexts = { zh, en } as const;

export const field = (page: Page, name: ContractCostsField) => page.locator(`#ccs-${name}`);
/** ✦, named by its aria-label. */
export const opener = (page: Page, language: Language) =>
  button(page, ccsTexts[language]["ccs.explain"]);
/** The sample button, which refills all eight inputs. */
export const sampleButton = (page: Page, language: Language) =>
  page.getByRole("button", { name: ccsTexts[language]["ccs.sample"], exact: true });
export const table = (page: Page, language: Language, key: TableKey) =>
  page.getByRole("table", { name: ccsTexts[language][key], exact: true });
/** The first result table, the capitalisation and amortisation of both costs. */
export const firstTable = (page: Page, language: Language) => table(page, language, "ccs.costs");
/** The result tables, as the 390 px layout reads them. */
export const RESULT_TABLES = ".ccs-table";

/** Sets the values given, in Tab order. */
export async function fillFa47(page: Page, values: Partial<ContractCostsSampleInputs>) {
  for (const [name, value] of Object.entries(values))
    await field(page, name as ContractCostsField).fill(value);
}

/** The eight values read back from the page. */
export async function expectFa47Inputs(page: Page, values: ContractCostsSampleInputs, at: string) {
  for (const [name, value] of Object.entries(values)) {
    const shown = await field(page, name as ContractCostsField).inputValue();
    assert.equal(shown, value, `${at}: ${name}`);
  }
}

/**
 * The page shows both tables with their rows in order and the case's figures, its two claims,
 * the footnote and no rule.
 */
export async function expectContractCosts(
  page: Page,
  language: Language,
  contrast: ContractCostsContrast,
  at: string,
) {
  const t = ccsTexts[language];
  await visible(firstTable(page, language));
  assert.equal(await page.locator(RESULT_TABLES).count(), TABLES.length, `${at}: the tables`);
  const expected = tableCells(contrast);
  for (const [index, key] of TABLES.entries()) {
    const body = table(page, language, key).locator("tbody");
    const rows = await body.locator("th[scope=row]").allTextContents();
    assert.deepEqual(
      rows,
      ROWS[key].map((row) => t[row]),
      `${at}: ${t[key]} rows`,
    );
    const cells = await body.locator("td.num").allTextContents();
    assert.deepEqual(cells, expected[index], `${at}: ${t[key]}`);
  }
  const claims = await page.locator(".ccs-claim").allTextContents();
  assert.deepEqual(claims, claimSentences(language, contrast), `${at}: the claims`);
  await visible(page.locator("p.ccs-note").getByText(t["ccs.rounding"], { exact: true }));
  assert.equal(await page.locator("ul.ccs-rules").count(), 0, `${at}: no rule`);
}

/** ✦'s blocked reason naming `name`: the first marked field (`fix`) or the first empty one. */
export function fieldReason(language: Language, kind: "fix" | "missing", name: ContractCostsField) {
  const t = ccsTexts[language];
  const text = t[kind === "fix" ? "ccs.fixField" : "ccs.missingField"];
  return text.replace("{field}", t[`ccs.${name}`]);
}

/** The hint under a whole-number field holding a fraction. */
export async function expectWholeHint(
  page: Page,
  language: Language,
  name: ContractCostsField,
  at: string,
) {
  const hint = page.locator(`#ccs-${name}-issue`);
  await visible(hint);
  assert.equal(await hint.textContent(), ccsTexts[language]["ccs.issue.whole"], `${at}: hint`);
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
  await visible(page.locator(".ccs-results > p.ccs-note").getByText(reason, { exact: true }));
  assert.equal(await page.locator(RESULT_TABLES).count(), 0, `${at}: no result`);
}

/** A whole-set rule broken: only its text, no claim, and ✦ blocked as out of the page's scope. */
export async function expectRuleBreak(
  page: Page,
  language: Language,
  code: ContractCostsRuleCode,
  at: string,
) {
  const t = ccsTexts[language];
  await visible(page.locator("ul.ccs-rules li").first());
  const rules = await page.locator("ul.ccs-rules li").allTextContents();
  assert.deepEqual(rules, [t[`ccs.rule.${code}`]], `${at}: the rule`);
  assert.equal(await page.locator(".ccs-claim").count(), 0, `${at}: no claim`);
  await expectBlockedReason(page, language, t["ccs.outOfScope"], at);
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
  assert.equal(frames.length, TABLES.length, `${at}: the two table frames`);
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
