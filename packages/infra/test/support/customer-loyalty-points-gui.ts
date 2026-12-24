// FAMA-92 (D1347): FA-45's page as the GUI tests read it — the eight inputs, the allocation and
// revenue tables, the two claim sentences, the rounding footnote and the whole-set rules' text —
// shared by the teaching-sample E2E (textbook-sample-fa45-gui) and the FA walk
// (textbook-walkthrough-fa45).
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import type {
  CustomerLoyaltyPointsField,
  CustomerLoyaltyPointsRuleCode,
} from "@erp/core/contracts/customer-loyalty-points";
import type {
  CustomerLoyaltyPointsContrast,
  CustomerLoyaltyPointsSampleInputs,
} from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import { customerLoyaltyPointsEn as en } from "../../../web/src/customer-loyalty-points/customer-loyalty-points-labels-en.ts";
import { customerLoyaltyPointsZh as zh } from "../../../web/src/customer-loyalty-points/customer-loyalty-points-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { button, visible } from "./business-events-gui.ts";
import {
  claimSentences,
  TABLES,
  type TableKey,
  tableCells,
} from "./customer-loyalty-points-gui-cells.ts";
import { activate, isFocused, tabTo } from "./textbook-walkthrough-keys.ts";
import { interpretPanel, type WriteGuard } from "./textbook-walkthrough.ts";

export const clpTexts = { zh, en } as const;

export const field = (page: Page, name: CustomerLoyaltyPointsField) => page.locator(`#clp-${name}`);
/** ✦, named by its aria-label. */
export const opener = (page: Page, language: Language) =>
  button(page, clpTexts[language]["clp.explain"]);
/** The sample button, which refills all eight inputs. */
export const sampleButton = (page: Page, language: Language) =>
  page.getByRole("button", { name: clpTexts[language]["clp.sample"], exact: true });
export const table = (page: Page, language: Language, key: TableKey) =>
  page.getByRole("table", { name: clpTexts[language][key], exact: true });
/** The first result table, the allocation. */
export const firstTable = (page: Page, language: Language) =>
  table(page, language, "clp.allocation");
/** The result tables, as the 390 px layout reads them. */
export const RESULT_TABLES = ".clp-table";

/** Sets the values given, in Tab order. */
export async function fillFa45(page: Page, values: Partial<CustomerLoyaltyPointsSampleInputs>) {
  for (const [name, value] of Object.entries(values))
    await field(page, name as CustomerLoyaltyPointsField).fill(value);
}

/** The eight values read back from the page. */
export async function expectFa45Inputs(
  page: Page,
  values: CustomerLoyaltyPointsSampleInputs,
  at: string,
) {
  for (const [name, value] of Object.entries(values)) {
    const shown = await field(page, name as CustomerLoyaltyPointsField).inputValue();
    assert.equal(shown, value, `${at}: ${name}`);
  }
}

/** The page shows both tables with the case's figures, its two claims, the footnote, no rule. */
export async function expectCustomerLoyaltyPoints(
  page: Page,
  language: Language,
  contrast: CustomerLoyaltyPointsContrast,
  at: string,
) {
  const t = clpTexts[language];
  await visible(firstTable(page, language));
  assert.equal(await page.locator(RESULT_TABLES).count(), TABLES.length, `${at}: the tables`);
  const expected = tableCells(contrast);
  for (const [index, key] of TABLES.entries()) {
    const cells = await table(page, language, key).locator("tbody td.num").allTextContents();
    assert.deepEqual(cells, expected[index], `${at}: ${t[key]}`);
  }
  const claims = await page.locator(".clp-claim").allTextContents();
  assert.deepEqual(claims, claimSentences(language, contrast), `${at}: the claims`);
  await visible(page.locator("p.clp-note").getByText(t["clp.rounding"], { exact: true }));
  assert.equal(await page.locator("ul.clp-rules").count(), 0, `${at}: no rule`);
}

/** ✦'s blocked reason naming `name`: the first marked field (`fix`) or the first empty one. */
export function fieldReason(
  language: Language,
  kind: "fix" | "missing",
  name: CustomerLoyaltyPointsField,
) {
  const t = clpTexts[language];
  const text = t[kind === "fix" ? "clp.fixField" : "clp.missingField"];
  return text.replace("{field}", t[`clp.${name}`]);
}

/** The hint under a whole-number field holding a fraction. */
export async function expectWholeHint(
  page: Page,
  language: Language,
  name: CustomerLoyaltyPointsField,
  at: string,
) {
  const hint = page.locator(`#clp-${name}-issue`);
  await visible(hint);
  assert.equal(await hint.textContent(), clpTexts[language]["clp.issue.whole"], `${at}: hint`);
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
  await visible(page.locator(".clp-results > p.clp-note").getByText(reason, { exact: true }));
  assert.equal(await page.locator(RESULT_TABLES).count(), 0, `${at}: no result`);
}

/** A whole-set rule broken: only its text, no claim, and ✦ blocked as out of the page's scope. */
export async function expectRuleBreak(
  page: Page,
  language: Language,
  code: CustomerLoyaltyPointsRuleCode,
  at: string,
) {
  const t = clpTexts[language];
  await visible(page.locator("ul.clp-rules li").first());
  const rules = await page.locator("ul.clp-rules li").allTextContents();
  assert.deepEqual(rules, [t[`clp.rule.${code}`]], `${at}: the rule`);
  assert.equal(await page.locator(".clp-claim").count(), 0, `${at}: no claim`);
  await expectBlockedReason(page, language, t["clp.outOfScope"], at);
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
