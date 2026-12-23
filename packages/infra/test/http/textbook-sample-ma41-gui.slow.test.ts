// FAMA-89 (D1337) acceptance #9: the MA-41 teaching sample end to end in real Chrome over a
// demo-AI server, once in Chinese (red) and once in English (green). "Open MA-41" in the companies
// list, the row after MA-36 in MA's 财务报表分析和财务预测 group, lands on the managerial statement
// analysis page with all ten inputs filled and no `sample` left in the address; the summary,
// DuPont and substitution tables match the sample (ROE 19.50 / 19.60, effects -1.50 / -0.50 /
// 2.10, total 0.10) and the claims say the spread is positive and leverage leads. ✦ opens by
// Enter and its answer quotes 19.60, 2.10, 7.00 and -1.50 with the method, substitution and claim
// sentences verbatim; Esc returns focus to ✦. I1 → 108000 (c) ties the three effects and ✦
// quotes 18.00 and 1.50; I1 back to 84000 and P1 → 189000 (h) turns the spread to zero with
// operations leading and ✦ quotes -12.00 and 7.00. From the sample, D0 2400000 (x1) leaves only the
// rule's text and blocks ✦ as out of scope: it stays in the Tab order with aria-disabled, its
// title and accessible description the same, and neither Enter nor a click asks the AI; D0 back,
// clearing I1 names it as missing and, I1 mended, D1 "1.234" (n4) names it as to fix. Nothing is
// written (D859).
import assert from "node:assert/strict";
import { test } from "vitest";
import type { Locator, Page } from "playwright";
import { ma41Contrasts, ma41ManagerialStatementAnalysis } from "@erp/core/textbook";
import { companyEn, companyZh } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectInView, expectNoOverflow } from "../support/ai-interpret-layout.ts";
import { runCase, type Theme, visible } from "../support/business-events-gui.ts";
import { accessibleDescription, interpretRequests } from "../support/interpret-blocked-gui.ts";
import {
  answerSentences,
  expectBlockedReason,
  expectMa41Inputs,
  expectResult,
  expectRuleBreak,
  fieldReason,
  fillMa41,
  type Ma41Case,
  msaTexts,
  opener,
  resultTable,
  sampleButton,
  shown,
} from "../support/managerial-statement-analysis-gui.ts";
import { interpretStatements, tabTo } from "../support/textbook-walkthrough-keys.ts";
import { interpretPanel, teachingOn, type WriteGuard } from "../support/textbook-walkthrough.ts";
import { walkthroughSuite } from "../support/textbook-walkthrough-suite.ts";

const suite = walkthroughSuite("textbook-sample-ma41");
/** The sample list, opened from the MA-4 company. */
const companies = () => `${suite.address}/#/companies?company=${suite.hosts["MA-4"]}`;
const sample = ma41ManagerialStatementAnalysis;
const { tied, zeroSpread } = ma41Contrasts;
const CHAPTER = "财务报表分析和财务预测";
const ROUTE = "#/management/managerial-statement-analysis";
const OPENER = ".msa-head .ai-interpret-open";

/** MA-41 follows MA-36 in MA's 财务报表分析和财务预测 group; its link opens the filled page. */
async function openFromCatalogue(page: Page, language: Language) {
  const company = language === "zh" ? companyZh : companyEn;
  await page.goto(companies());
  const title = page.locator("th.textbook-chapter-title", { hasText: new RegExp(`^${CHAPTER}$`) });
  const chapter = page.locator("tbody.textbook-chapter").filter({ has: title });
  const open = `${company["co.open"]} MA-41`;
  const link = chapter.getByRole("link", { name: open, exact: true });
  await visible(link);
  const links = await chapter
    .getByRole("link")
    .evaluateAll((all) => all.map((a) => a.getAttribute("aria-label")));
  const at = links.indexOf(open);
  assert.equal(links[at - 1], `${company["co.open"]} MA-36`, `MA-41 follows MA-36: ${links}`);
  const section = chapter.locator(
    "xpath=preceding-sibling::tbody[contains(@class,'textbook-section')][1]",
  );
  const heading = (await section.textContent()) ?? "";
  assert.ok(heading.includes(company["tb.sectionMa"]), `MA-41 is listed under ${heading}`);
  await link.click();
  await page.waitForURL((url) => url.hash.startsWith(ROUTE) && !url.href.includes("sample="));
  await visible(resultTable(page, language, "msa.summary"));
  assert.ok(!page.url().includes("sample="), "MA-41: the address keeps no sample");
  await expectMa41Inputs(page, sample.inputs, "MA-41 opened");
}

/** ✦ is blocked for `reason`: still reached by Tab, and neither Enter nor a click asks the AI. */
async function expectBlocked(page: Page, language: Language, reason: string, at: string) {
  const star = opener(page, language);
  await visible(star);
  await expectBlockedReason(page, language, reason, at);
  assert.equal(
    await accessibleDescription(page, OPENER),
    reason,
    `${at}: ✦ accessible description`,
  );
  const sent = await interpretRequests(page, async () => {
    await tabTo(page, star);
    await page.keyboard.press("Enter");
    // Playwright waits for an aria-disabled button to enable; the page must ignore the click.
    await star.click({ force: true });
    await page.waitForTimeout(300);
  });
  assert.deepEqual(sent, [], `${at}: no interpretation requested`);
  assert.equal(await star.getAttribute("aria-expanded"), "false", `${at}: ✦ stays closed`);
  assert.equal(await interpretPanel(page, language).count(), 0, `${at}: no panel`);
  await expectNoOverflow(page, at);
}

/** ✦ by Enter: the answer quotes `figures` and the sentences of `contrast` verbatim. */
async function interpretAnalysis(
  page: Page,
  writes: WriteGuard,
  { language, at }: { language: Language; at: string },
  contrast: Ma41Case,
  figures: readonly string[],
) {
  const star = opener(page, language);
  await visible(star);
  assert.notEqual(await star.getAttribute("aria-disabled"), "true", `${at}: ✦ enabled`);
  const quotes = [...figures, ...answerSentences(language, contrast)];
  const whileOpen = async (panel: Locator) => {
    await expectInView(resultTable(page, language, "msa.dupont"), panel, at);
    await expectNoOverflow(page, at);
  };
  const name = msaTexts[language]["msa.explain"];
  await interpretStatements(page, writes, "MA-41", quotes, name, whileOpen, language);
}

/** The sample's quotes: this year's ROE, the leverage effect, the spread and the operating effect. */
const { expected } = sample;
const sampleFigures = [
  shown(expected.current.returnOnEquity),
  shown(expected.effects.leverage),
  shown(expected.current.spread),
  shown(expected.effects.operating),
];

/** Step 4: I1 → 108000 (c) quotes 18.00 and 1.50; I1 → 84000 and P1 → 189000 (h) -12.00 and 7.00. */
async function expectClaimsChange(page: Page, writes: WriteGuard, language: Language) {
  const changes = [
    [
      { currentInterest: "108000" },
      tied,
      "c",
      [shown(tied.expected.current.returnOnEquity), shown(tied.expected.effects.leverage)],
    ],
    [
      { currentInterest: sample.inputs.currentInterest, currentOperatingProfit: "189000" },
      zeroSpread,
      "h",
      [
        shown(zeroSpread.expected.effects.operating),
        shown(zeroSpread.expected.current.returnOnEquity),
      ],
    ],
  ] as const;
  for (const [change, contrast, name, figures] of changes) {
    await fillMa41(page, change);
    const at = `MA-41 ${language} ${name}`;
    await expectResult(page, language, contrast, at);
    await expectNoOverflow(page, at);
    await interpretAnalysis(page, writes, { language, at }, contrast, figures);
  }
}

/** Steps 5–6: D0 2400000 (x1) is out of scope; D0 back, I1 cleared, then I1 back and D1 "1.234". */
async function expectRefusals(page: Page, language: Language) {
  await sampleButton(page, language).click();
  await fillMa41(page, { priorNetDebt: "2400000" });
  await expectRuleBreak(page, language, "equity_not_positive", `MA-41 ${language} x1`);
  const outOfScope = msaTexts[language]["msa.outOfScope"];
  await expectBlocked(page, language, outOfScope, `MA-41 ${language} x1`);
  await fillMa41(page, { priorNetDebt: sample.inputs.priorNetDebt, currentInterest: "" });
  const missing = fieldReason(language, "missing", "currentInterest");
  await expectBlocked(page, language, missing, `MA-41 ${language} I1 cleared`);
  await fillMa41(page, { currentInterest: sample.inputs.currentInterest, currentNetDebt: "1.234" });
  const fix = fieldReason(language, "fix", "currentNetDebt");
  await expectBlocked(page, language, fix, `MA-41 ${language} n4`);
}

function sampleCase(language: Language, theme: Theme) {
  const name = `textbook-sample-ma41-${language}`;
  test(`MA-41 from the sample list to ✦, changed claims and the refusals (${language}, ${theme})`, async () => {
    await runCase(suite.options(name, language, theme), async (page) => {
      const writes = suite.guard();
      await teachingOn(page, language, theme);
      await openFromCatalogue(page, language);
      await expectNoOverflow(page, `MA-41 ${language} opened`);
      await expectResult(page, language, sample, `MA-41 ${language}`);
      const at = `MA-41 ${language} with ✦`;
      await interpretAnalysis(page, writes, { language, at }, sample, sampleFigures);
      await expectClaimsChange(page, writes, language);
      await writes.unchanged(`MA-41 ${language} edits`, () => expectRefusals(page, language));
    });
  }, 120_000);
}

sampleCase("zh", "red");
sampleCase("en", "green");
