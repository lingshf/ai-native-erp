// FAMA-75 (D1309) FA-38, the lessor-lease step of the financial-accounting walk (zh, red), by
// keyboard alone: "打开 FA-38" in the companies list fills the sample and leaves no `sample` in the
// address; the classification table says a finance lease and the schedule's five rows match the
// sample's. ✦ opened by Enter quotes 421,236.38, 436,181.54, 520,000.00 and 83,818.46 and the
// three sentences; Esc returns focus to ✦. L → 7 (a) is still a finance lease by the present-value
// test; U → 200000 (c) makes an operating lease, its rental income shown and no schedule; n → 8
// (n4) leaves only the rule's text and blocks ✦ as out of scope; clearing U names it. At 390 px,
// w1 in Chinese (green) and c in English (red) show their figures whole, scroll inside the tables
// only, nothing overflows and no number is broken across lines, ✦ opened there covering the page
// (D947); n4 in Chinese and in English shows the rule's text, the same as ✦'s title. Every amount
// is written by `money()` (D1228). Nothing is written.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import {
  fa38Contrasts,
  fa38LessorLease,
  fa38RuleBreaks,
  fa38Rows,
  type LessorLeaseContrast,
  type LessorLeaseSampleInputs,
} from "@erp/core/textbook";
import { interpretLabels } from "../../../web/src/ai-interpret/interpret-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectNoOverflow, expectOverlay, expectTableContained } from "./ai-interpret-layout.ts";
import { button, type Theme, visible } from "./business-events-gui.ts";
import {
  claimSentences,
  classificationTable,
  expectBlockedReason,
  expectLessorLease,
  expectRuleBreak,
  field,
  fieldReason,
  fillFa38,
  llTexts,
  opener,
  scheduleTable,
} from "./lessor-lease-gui.ts";
import {
  activate,
  interpretStatements,
  isFocused,
  openFromList,
  tabTo,
} from "./textbook-walkthrough-keys.ts";
import { brokenWords } from "./textbook-walkthrough-layout.ts";
import { expectTheme, interpretPanel, money, type WriteGuard } from "./textbook-walkthrough.ts";

const sample = fa38LessorLease;
const { longLife, operating, w1 } = fa38Contrasts;

/** Steps 4–7: a, then c (operating, no schedule), then n → 8 (n4), then U cleared. */
async function expectContrasts(page: Page) {
  await field(page, "usefulLife").fill("7");
  await expectLessorLease(page, "zh", longLife, "FA-38 a");
  await field(page, "unguaranteedResidual").fill("200000");
  await expectLessorLease(page, "zh", operating, "FA-38 c");
  await field(page, "periods").fill("8");
  await expectRuleBreak(page, "zh", "FA-38 n4");
  await field(page, "unguaranteedResidual").fill("");
  assert.equal(await classificationTable(page, "zh").count(), 0, "FA-38 U cleared: no result");
  const missing = fieldReason("zh", "missing", "unguaranteedResidual");
  await expectBlockedReason(page, "zh", missing, "FA-38 U cleared");
}

const NARROW = 390;
type Narrow = { name: string; language: Language; theme: Theme };
/** D1309 窄屏: w1 and c with their figures, n4 in both languages with the rule's text. */
const matrix: readonly (Narrow & {
  lease?: LessorLeaseContrast;
  inputs: LessorLeaseSampleInputs;
})[] = [
  { name: "w1", language: "zh", theme: "green", lease: w1, inputs: w1.inputs },
  { name: "c", language: "en", theme: "red", lease: operating, inputs: operating.inputs },
  { name: "n4", language: "zh", theme: "red", inputs: fa38RuleBreaks[0]?.inputs ?? sample.inputs },
  {
    name: "n4",
    language: "en",
    theme: "green",
    inputs: fa38RuleBreaks[0]?.inputs ?? sample.inputs,
  },
];

/** The case's figures, shown whole on one line, each table scrolling inside its own frame. */
async function expectWidest(
  page: Page,
  language: Language,
  lease: LessorLeaseContrast,
  at: string,
) {
  await expectLessorLease(page, language, lease, at);
  await expectTableContained(page, classificationTable(page, language), at);
  const finance = lease.expected.classification === "finance";
  if (finance) {
    const rows = await scheduleTable(page, language).locator("tbody tr").count();
    assert.equal(rows, Number(lease.inputs.periods), `${at}: one schedule row a period`);
    await expectTableContained(page, scheduleTable(page, language), at);
  }
  const layout = await brokenWords(page, ".ll-table, .ll-schedule-table");
  assert.equal(layout.tables, finance ? 3 : 2, `${at}: the result tables`);
  assert.deepEqual(layout.broken, [], `${at}: numbers kept on one line`);
}

/** ✦ by keyboard at 390 px covers the page (D947); Esc returns focus to ✦. */
async function expectPanel(page: Page, writes: WriteGuard, language: Language, at: string) {
  const star = opener(page, language);
  await writes.unchanged(`${at} with ✦`, async () => {
    await activate(page, star);
    const panel = interpretPanel(page, language);
    await visible(panel);
    await expectOverlay(page, panel, NARROW);
    await tabTo(page, button(panel, interpretLabels[language].collapse));
    await page.keyboard.press("Escape");
    await panel.waitFor({ state: "detached" });
  });
  assert.ok(await isFocused(star), `${at}: focus returns to ✦`);
}

/** Switches the shell's language and theme with its own selects, then reloads FA-38. */
async function dress(page: Page, language: Language, theme: Theme) {
  await page.locator("#workspace-language").selectOption(language);
  await page.locator("#workspace-theme").selectOption(theme);
  const t = llTexts[language];
  await visible(page.getByRole("heading", { name: t["ll.title"], level: 2, exact: true }));
  await expectTheme(page, theme);
  await page.getByRole("button", { name: t["ll.sample"], exact: true }).click();
  await expectLessorLease(page, language, sample, `FA-38 ${language}`);
}

/** At 390 px, the matrix: whole figures or the rule, no break or overflow; then zh and red again. */
async function expectNarrow(page: Page, writes: WriteGuard) {
  const viewport = page.viewportSize();
  try {
    for (const { name, language, theme, lease, inputs } of matrix) {
      const at = `FA-38 ${name} ${language}`;
      await dress(page, language, theme);
      await page.setViewportSize({ width: NARROW, height: 844 });
      await fillFa38(page, inputs);
      if (lease) await expectWidest(page, language, lease, at);
      else await expectRuleBreak(page, language, at);
      await expectNoOverflow(page, `${at} at 390 px`);
      if (lease) await expectPanel(page, writes, language, at);
      if (viewport) await page.setViewportSize(viewport);
    }
  } finally {
    if (viewport) await page.setViewportSize(viewport);
    await dress(page, "zh", "red");
  }
}

/** FA-38 from the list of `host`: the sample, ✦, a, c, n4, U cleared, then the 390 px matrix. */
export async function walkFa38(
  page: Page,
  guard: WriteGuard,
  { address, host }: { address: string; host: string },
) {
  const route = `#/lessor-lease?company=${host}`;
  await openFromList(page, { address, host }, "FA-38", route);
  await expectLessorLease(page, "zh", sample, "FA-38", fa38Rows);
  const { receiptsPresentValue, fairValue, grossInvestment, unearnedFinanceIncome } =
    sample.expected;
  const amounts = [
    receiptsPresentValue,
    fairValue,
    grossInvestment ?? "",
    unearnedFinanceIncome ?? "",
  ];
  const quotes = [...amounts.map(money), ...claimSentences("zh", sample)];
  await interpretStatements(page, guard, "FA-38", quotes, llTexts.zh["ll.explain"]);
  await expectContrasts(page);
  await expectNarrow(page, guard);
}
