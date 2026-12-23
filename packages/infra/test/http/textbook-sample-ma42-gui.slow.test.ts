// FAMA-91 (D1341) acceptance #9: the MA-42 teaching sample end to end in real Chrome over a
// demo-AI server, once in Chinese (red) and once in English (green). "Open MA-42" in the companies
// list, the row after MA-37 in MA's 营运资本管理 group, lands on the working capital financing page
// with all six inputs filled and no `sample` left in the address; the long-term sources and trough
// and peak tables match the sample (sources 7,500,000.00, ratios 1.25 / 0.50, idle funds
// 500,000.00, temporary debt 0.00 / 2,500,000.00) and the claims say conservative with peak
// borrowing. ✦ opens by Enter and its answer quotes 7,500,000.00, 1.25, 0.50, 500,000.00 and
// 2,500,000.00 with the method and claim sentences verbatim; Esc returns focus to ✦. EQ → 3000000
// (b) turns the strategy aggressive and ✦ quotes 0.75 and 3,500,000.00; EQ back and VCA → 500000
// (c) needs no peak borrowing. From the sample, LA 7500000.01 (x1) leaves only the rule's text and
// blocks ✦ as out of scope: it stays in the Tab order with aria-disabled, its title and accessible
// description the same, and neither Enter nor a click asks the AI; LA back, clearing EQ names it as
// missing and, EQ mended, VCA "1.234" (n4) names it as to fix. Nothing is written (D859).
import assert from "node:assert/strict";
import { test } from "vitest";
import type { Locator, Page } from "playwright";
import { ma42Contrasts, ma42WorkingCapitalFinancing } from "@erp/core/textbook";
import { companyEn, companyZh } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectInView, expectNoOverflow } from "../support/ai-interpret-layout.ts";
import { runCase, type Theme, visible } from "../support/business-events-gui.ts";
import { accessibleDescription, interpretRequests } from "../support/interpret-blocked-gui.ts";
import { interpretStatements, tabTo } from "../support/textbook-walkthrough-keys.ts";
import { interpretPanel, teachingOn, type WriteGuard } from "../support/textbook-walkthrough.ts";
import { walkthroughSuite } from "../support/textbook-walkthrough-suite.ts";
import {
  answerSentences,
  expectBlockedReason,
  expectMa42Inputs,
  expectResult,
  expectRuleBreak,
  fieldReason,
  fillMa42,
  type Ma42Case,
  opener,
  resultTable,
  sampleButton,
  shown,
  wcfTexts,
} from "../support/working-capital-financing-gui.ts";

const suite = walkthroughSuite("textbook-sample-ma42");
/** The sample list, opened from the MA-4 company. */
const companies = () => `${suite.address}/#/companies?company=${suite.hosts["MA-4"]}`;
const sample = ma42WorkingCapitalFinancing;
const { aggressive, noPeakBorrowing } = ma42Contrasts;
const CHAPTER = "营运资本管理";
const ROUTE = "#/management/working-capital-financing";
const OPENER = ".wcf-head .ai-interpret-open";

/** MA-42 follows MA-37 in MA's 营运资本管理 group; its link opens the filled page. */
async function openFromCatalogue(page: Page, language: Language) {
  const company = language === "zh" ? companyZh : companyEn;
  await page.goto(companies());
  const title = page.locator("th.textbook-chapter-title", { hasText: new RegExp(`^${CHAPTER}$`) });
  const chapter = page.locator("tbody.textbook-chapter").filter({ has: title });
  const open = `${company["co.open"]} MA-42`;
  const link = chapter.getByRole("link", { name: open, exact: true });
  await visible(link);
  const links = await chapter
    .getByRole("link")
    .evaluateAll((all) => all.map((a) => a.getAttribute("aria-label")));
  const at = links.indexOf(open);
  assert.equal(links[at - 1], `${company["co.open"]} MA-37`, `MA-42 follows MA-37: ${links}`);
  const section = chapter.locator(
    "xpath=preceding-sibling::tbody[contains(@class,'textbook-section')][1]",
  );
  const heading = (await section.textContent()) ?? "";
  assert.ok(heading.includes(company["tb.sectionMa"]), `MA-42 is listed under ${heading}`);
  await link.click();
  await page.waitForURL((url) => url.hash.startsWith(ROUTE) && !url.href.includes("sample="));
  await visible(resultTable(page, language, "wcf.pointsTable"));
  assert.ok(!page.url().includes("sample="), "MA-42: the address keeps no sample");
  await expectMa42Inputs(page, sample.inputs, "MA-42 opened");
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
async function interpretFinancing(
  page: Page,
  writes: WriteGuard,
  { language, at }: { language: Language; at: string },
  contrast: Ma42Case,
  figures: readonly string[],
) {
  const star = opener(page, language);
  await visible(star);
  assert.notEqual(await star.getAttribute("aria-disabled"), "true", `${at}: ✦ enabled`);
  const quotes = [...figures, ...answerSentences(language, contrast)];
  const whileOpen = async (panel: Locator) => {
    await expectInView(resultTable(page, language, "wcf.pointsTable"), panel, at);
    await expectNoOverflow(page, at);
  };
  const name = wcfTexts[language]["wcf.explain"];
  await interpretStatements(page, writes, "MA-42", quotes, name, whileOpen, language);
}

/** The sample's quotes: long-term sources, both ratios, the trough's idle funds, the peak's debt. */
const { expected } = sample;
const sampleFigures = [
  shown(expected.longTermSources),
  shown(expected.trough.ratio),
  shown(expected.peak.ratio),
  shown(expected.trough.idleFunds),
  shown(expected.peak.temporaryDebt),
];

/** Step 4: EQ → 3000000 (b) quotes 0.75 and 3,500,000.00; EQ back and VCA → 500000 (c). */
async function expectClaimsChange(page: Page, writes: WriteGuard, language: Language) {
  const changes = [
    [
      { equity: "3000000" },
      aggressive,
      "b",
      [shown(aggressive.expected.trough.ratio), shown(aggressive.expected.peak.temporaryDebt)],
    ],
    [{ equity: sample.inputs.equity, volatileCurrentAssets: "500000" }, noPeakBorrowing, "c", []],
  ] as const;
  for (const [change, contrast, name, figures] of changes) {
    await fillMa42(page, change);
    const at = `MA-42 ${language} ${name}`;
    await expectResult(page, language, contrast, at);
    await expectNoOverflow(page, at);
    await interpretFinancing(page, writes, { language, at }, contrast, figures);
  }
}

/** Steps 5–6: LA 7500000.01 (x1) is out of scope; LA back, EQ cleared, then EQ back and n4. */
async function expectRefusals(page: Page, language: Language) {
  await sampleButton(page, language).click();
  await fillMa42(page, { longTermAssets: "7500000.01" });
  await expectRuleBreak(page, language, "long_term_assets_not_covered", `MA-42 ${language} x1`);
  const outOfScope = wcfTexts[language]["wcf.outOfScope"];
  await expectBlocked(page, language, outOfScope, `MA-42 ${language} x1`);
  await fillMa42(page, { longTermAssets: sample.inputs.longTermAssets, equity: "" });
  const missing = fieldReason(language, "missing", "equity");
  await expectBlocked(page, language, missing, `MA-42 ${language} EQ cleared`);
  await fillMa42(page, { equity: sample.inputs.equity, volatileCurrentAssets: "1.234" });
  const fix = fieldReason(language, "fix", "volatileCurrentAssets");
  await expectBlocked(page, language, fix, `MA-42 ${language} n4`);
}

function sampleCase(language: Language, theme: Theme) {
  const name = `textbook-sample-ma42-${language}`;
  test(`MA-42 from the sample list to ✦, changed claims and the refusals (${language}, ${theme})`, async () => {
    await runCase(suite.options(name, language, theme), async (page) => {
      const writes = suite.guard();
      await teachingOn(page, language, theme);
      await openFromCatalogue(page, language);
      await expectNoOverflow(page, `MA-42 ${language} opened`);
      await expectResult(page, language, sample, `MA-42 ${language}`);
      const at = `MA-42 ${language} with ✦`;
      await interpretFinancing(page, writes, { language, at }, sample, sampleFigures);
      await expectClaimsChange(page, writes, language);
      await writes.unchanged(`MA-42 ${language} edits`, () => expectRefusals(page, language));
    });
  }, 120_000);
}

sampleCase("zh", "red");
sampleCase("en", "green");
