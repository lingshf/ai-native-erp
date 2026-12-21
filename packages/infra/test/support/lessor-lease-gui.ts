// FAMA-75 (D1309): FA-38's page as the GUI tests read it — its fields, the classification table,
// the investment or rental-income table, the finance-income schedule, the claim and detail
// sentences and the whole-set rule's text, each amount written by `money()` (D1228) — shared by
// the teaching-sample E2E (textbook-sample-fa38-gui) and the FA walk (textbook-walkthrough-fa38).
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import {
  lessorLeaseClaimFigures,
  lessorLeaseClaimInputs,
  lessorLeaseClaimText,
  lessorLeaseDetailText,
} from "@erp/core/contracts/lessor-lease";
import type {
  LessorLeaseContrast,
  LessorLeaseRowExpectation,
  LessorLeaseSampleInputs,
} from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { lessorLeaseEn as en } from "../../../web/src/lessor-lease/lessor-lease-labels-en.ts";
import { lessorLeaseZh as zh } from "../../../web/src/lessor-lease/lessor-lease-labels.ts";
import { button, visible } from "./business-events-gui.ts";
import { activate, isFocused, tabTo } from "./textbook-walkthrough-keys.ts";
import { interpretPanel, money, type WriteGuard } from "./textbook-walkthrough.ts";

export const llTexts = { zh, en } as const;
export type Fa38Field = keyof LessorLeaseSampleInputs;

export const field = (page: Page, name: Fa38Field) => page.locator(`#ll-${name}`);
/** ✦, named by its aria-label. */
export const opener = (page: Page, language: Language) =>
  button(page, llTexts[language]["ll.explain"]);
const table = (page: Page, language: Language, key: keyof typeof zh) =>
  page.getByRole("table", { name: llTexts[language][key], exact: true });
export const classificationTable = (page: Page, language: Language) =>
  table(page, language, "ll.classificationTable");
export const scheduleTable = (page: Page, language: Language) =>
  table(page, language, "ll.schedule");

/** Types the five inputs in Tab order. */
export async function fillFa38(page: Page, inputs: LessorLeaseSampleInputs) {
  for (const [name, value] of Object.entries(inputs))
    await field(page, name as Fa38Field).fill(value);
}

/** The five inputs read back from the page. */
export async function expectFa38Inputs(page: Page, inputs: LessorLeaseSampleInputs, at: string) {
  for (const [name, value] of Object.entries(inputs))
    assert.equal(await field(page, name as Fa38Field).inputValue(), value, `${at}: ${name}`);
}

/** The term and present-value sentences, then the detail sentence, amounts by `money()`. */
export function claimSentences(language: Language, { inputs, expected }: LessorLeaseContrast) {
  const figures = lessorLeaseClaimFigures(expected, lessorLeaseClaimInputs(inputs), money);
  return [
    ...lessorLeaseClaimText(language, expected.claims, figures),
    lessorLeaseDetailText(language, expected.classification, figures),
  ];
}

/** The classification table's five cells: PVp, FV, both tests and the classification in words. */
export function classificationCells(language: Language, { expected }: LessorLeaseContrast) {
  const t = llTexts[language];
  return [
    money(expected.receiptsPresentValue),
    money(expected.fairValue),
    t[`ll.test.${expected.claims.term}`],
    t[`ll.test.${expected.claims.presentValue}`],
    t[`ll.class.${expected.classification}`],
  ];
}

/** The finance lease's G, N, UF, or the operating lease's rent each period and over the term. */
export function measurementCells({ inputs, expected }: LessorLeaseContrast) {
  const { grossInvestment, netInvestment, unearnedFinanceIncome } = expected;
  if (grossInvestment === null || netInvestment === null || unearnedFinanceIncome === null)
    return [lessorLeaseClaimInputs(inputs).rent, expected.totalRentalIncome].map(money);
  return [grossInvestment, netInvestment, unearnedFinanceIncome].map(money);
}

/** The schedule's body, row by row: opening, finance income, receipt and closing. */
export const scheduleCells = (rows: readonly LessorLeaseRowExpectation[]) =>
  rows.flatMap(({ opening, interest, receipt, closing }) =>
    [opening, interest, receipt, closing].map(money),
  );

/**
 * The page shows exactly the case's classification, its investment (and, given `rows`, the
 * schedule) or its rental income without a schedule, and the three sentences.
 */
export async function expectLessorLease(
  page: Page,
  language: Language,
  lease: LessorLeaseContrast,
  at: string,
  rows?: readonly LessorLeaseRowExpectation[],
) {
  const t = llTexts[language];
  const classification = classificationTable(page, language);
  await visible(classification);
  const cells = await classification.locator("td").allTextContents();
  assert.deepEqual(cells, classificationCells(language, lease), `${at}: the classification`);
  const finance = lease.expected.classification === "finance";
  const measured = table(page, language, finance ? "ll.investment" : "ll.rental");
  const amounts = await measured.locator("td.num").allTextContents();
  assert.deepEqual(
    amounts,
    measurementCells(lease),
    `${at}: ${t[finance ? "ll.investment" : "ll.rental"]}`,
  );
  const schedule = scheduleTable(page, language);
  if (!finance) assert.equal(await schedule.count(), 0, `${at}: no schedule`);
  if (rows) {
    const body = await schedule.locator("tbody td.num").allTextContents();
    assert.deepEqual(body, scheduleCells(rows), `${at}: the schedule`);
    const totals = await schedule.locator("tfoot td.num").allTextContents();
    const { unearnedFinanceIncome, totalRentalIncome } = lease.expected;
    assert.deepEqual(
      totals,
      [unearnedFinanceIncome ?? "", totalRentalIncome].map(money),
      `${at}: Σ`,
    );
  }
  const claims = await page.locator(".ll-claim").allTextContents();
  assert.deepEqual(claims, claimSentences(language, lease), `${at}: the claims`);
}

/** ✦'s blocked reason naming `name`: the first marked field (`fix`) or the first empty one. */
export function fieldReason(language: Language, kind: "fix" | "missing", name: Fa38Field) {
  const t = llTexts[language];
  const text = t[kind === "fix" ? "ll.fixField" : "ll.missingField"];
  return text.replace("{field}", t[`ll.${name}`]);
}

/** ✦ blocked for `reason`: its title and the page's note both say it. */
export async function expectBlockedReason(
  page: Page,
  language: Language,
  reason: string,
  at: string,
) {
  const star = opener(page, language);
  assert.equal(await star.getAttribute("aria-disabled"), "true", `${at}: ✦ aria-disabled`);
  assert.equal(await star.getAttribute("title"), reason, `${at}: ✦ title`);
  await visible(page.locator("p.ll-note").getByText(reason, { exact: true }));
}

/** n4: no result tables, only the rule's text, and ✦ blocked as out of the page's scope. */
export async function expectRuleBreak(page: Page, language: Language, at: string) {
  const t = llTexts[language];
  assert.equal(await classificationTable(page, language).count(), 0, `${at}: no table`);
  const rules = await page.locator("ul.ll-rules li").allTextContents();
  assert.deepEqual(rules, [t["ll.rule.term_exceeds_life"]], `${at}: the rule`);
  await expectBlockedReason(page, language, t["ll.outOfScope"], at);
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
