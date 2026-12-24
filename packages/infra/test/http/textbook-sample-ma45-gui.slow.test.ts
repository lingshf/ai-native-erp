// FAMA-97 (D1362) acceptance #9: the MA-45 teaching sample end to end in real Chrome over a
// demo-AI server, once in Chinese (red) and once in English (green). "Open MA-45" in the companies
// list, the row after MA-40 in MA's 投资项目资本预算 group, lands on the unequal-life projects page
// with all seven inputs filled and no `sample` left in the address; the common period is 6 years
// and the table matches the sample with the projectA and misleads claims and the rounding
// footnote. ✦ opens by Enter and its answer quotes 11,908.34, 14,210.43, 4,788.52, 3,262.82 and
// 20,855.25 with the facts, method, claim and closing sentences verbatim; Esc returns focus to ✦.
// IB → 140000 (b) makes B the choice and ✦ quotes 34,210.43 and 7,854.97; from the sample, IA
// 115000 and IB 179000 (g) make neither acceptable and ✦ quotes -3,091.66 (the page "−3,091.66").
// From the sample, nB → 3 (x1) leaves only the rule's text and blocks ✦ as out of scope: it stays
// in the Tab order with aria-disabled, its title and accessible description the same, and neither
// Enter nor a click asks the AI; nB back, clearing IA names it as missing and, mended, nA "3.5"
// (n3) names nA as to fix. Nothing is written (D859).
import assert from "node:assert/strict";
import { test } from "vitest";
import type { Locator, Page } from "playwright";
import { ma45Contrasts, ma45UnequalLifeProjects } from "@erp/core/textbook";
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
  expectMa45Inputs,
  expectResult,
  expectRuleBreak,
  fieldReason,
  fillMa45,
  type Ma45Case,
  opener,
  quoted,
  resultTable,
  sampleButton,
  ulpTexts,
} from "../support/unequal-life-projects-gui.ts";

const suite = walkthroughSuite("textbook-sample-ma45");
/** The sample list, opened from the MA-4 company. */
const companies = () => `${suite.address}/#/companies?company=${suite.hosts["MA-4"]}`;
const sample = ma45UnequalLifeProjects;
const { agreesB, neitherMisleads } = ma45Contrasts;
const CHAPTER = "投资项目资本预算";
const ROUTE = "#/management/unequal-life-projects";
const OPENER = ".ulp-head .ai-interpret-open";

/** MA-45 follows MA-40 in MA's 投资项目资本预算 group; its link opens the filled page. */
async function openFromCatalogue(page: Page, language: Language) {
  const company = language === "zh" ? companyZh : companyEn;
  await page.goto(companies());
  const title = page.locator("th.textbook-chapter-title", { hasText: new RegExp(`^${CHAPTER}$`) });
  const chapter = page.locator("tbody.textbook-chapter").filter({ has: title });
  const open = `${company["co.open"]} MA-45`;
  const link = chapter.getByRole("link", { name: open, exact: true });
  await visible(link);
  const links = await chapter
    .getByRole("link")
    .evaluateAll((all) => all.map((a) => a.getAttribute("aria-label")));
  const at = links.indexOf(open);
  assert.equal(links[at - 1], `${company["co.open"]} MA-40`, `MA-45 follows MA-40: ${links}`);
  const section = chapter.locator(
    "xpath=preceding-sibling::tbody[contains(@class,'textbook-section')][1]",
  );
  const heading = (await section.textContent()) ?? "";
  assert.ok(heading.includes(company["tb.sectionMa"]), `MA-45 is listed under ${heading}`);
  await link.click();
  await page.waitForURL((url) => url.hash.startsWith(ROUTE) && !url.href.includes("sample="));
  await visible(resultTable(page, language));
  assert.ok(!page.url().includes("sample="), "MA-45: the address keeps no sample");
  await expectMa45Inputs(page, sample.inputs, "MA-45 opened");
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

/** ✦ by Enter: the answer quotes `figures` and the answer's sentences for `contrast`. */
async function interpretUnequalLifeProjects(
  page: Page,
  writes: WriteGuard,
  { language, at }: { language: Language; at: string },
  contrast: Ma45Case,
  figures: readonly string[],
) {
  const star = opener(page, language);
  await visible(star);
  assert.notEqual(await star.getAttribute("aria-disabled"), "true", `${at}: ✦ enabled`);
  const quotes = [...figures, ...answerSentences(language, contrast)];
  const whileOpen = async (panel: Locator) => {
    await expectInView(resultTable(page, language), panel, at);
    await expectNoOverflow(page, at);
  };
  const explain = ulpTexts[language]["ulp.explain"];
  await interpretStatements(page, writes, "MA-45", quotes, explain, whileOpen, language);
}

/** The sample's quotes: both net present values and annuities, and A's repeated value. */
const { projectA, projectB } = sample.expected;
const sampleFigures = [
  projectA.netPresentValue,
  projectB.netPresentValue,
  projectA.equivalentAnnuity,
  projectB.equivalentAnnuity,
  projectA.commonPeriodValue,
].map(quoted);

/** Step 4: IB → 140000 (b) makes B the choice; then IA 115000 and IB 179000 (g), neither. */
async function expectClaimsChange(page: Page, writes: WriteGuard, language: Language) {
  await fillMa45(page, { investmentB: "140000" });
  let at = `MA-45 ${language} b`;
  await expectResult(page, language, agreesB, at);
  await expectNoOverflow(page, at);
  const b = agreesB.expected.projectB;
  const bFigures = [quoted(b.netPresentValue), quoted(b.equivalentAnnuity)];
  await interpretUnequalLifeProjects(page, writes, { language, at }, agreesB, bFigures);
  await sampleButton(page, language).click();
  await fillMa45(page, { investmentA: "115000", investmentB: "179000" });
  at = `MA-45 ${language} g`;
  await expectResult(page, language, neitherMisleads, at);
  await expectNoOverflow(page, at);
  const gFigures = [quoted(neitherMisleads.expected.projectA.netPresentValue)];
  assert.deepEqual(gFigures, ["-3,091.66"], `${at}: the quoted loss`);
  await interpretUnequalLifeProjects(page, writes, { language, at }, neitherMisleads, gFigures);
}

/** Steps 5–6: nB at 3 (x1) is out of scope; then IA cleared, then n3. */
async function expectRefusals(page: Page, language: Language) {
  await sampleButton(page, language).click();
  await fillMa45(page, { lifeB: "3" });
  await expectRuleBreak(page, language, "same_life", `MA-45 ${language} x1`);
  const outOfScope = ulpTexts[language]["ulp.outOfScope"];
  await expectBlocked(page, language, outOfScope, `MA-45 ${language} x1`);
  await fillMa45(page, { lifeB: sample.inputs.lifeB, investmentA: "" });
  const missing = fieldReason(language, "missing", "investmentA");
  await expectBlocked(page, language, missing, `MA-45 ${language} IA cleared`);
  await fillMa45(page, { investmentA: sample.inputs.investmentA, lifeA: "3.5" });
  const fix = fieldReason(language, "fix", "lifeA");
  await expectBlocked(page, language, fix, `MA-45 ${language} n3`);
  const hint = page.locator("#ulp-lifeA-issue");
  assert.equal(await hint.textContent(), ulpTexts[language]["ulp.issue.whole"], "n3: the hint");
}

function sampleCase(language: Language, theme: Theme) {
  const name = `textbook-sample-ma45-${language}`;
  test(`MA-45 from the sample list to ✦, changed claims and the refusals (${language}, ${theme})`, async () => {
    await runCase(suite.options(name, language, theme), async (page) => {
      const writes = suite.guard();
      await teachingOn(page, language, theme);
      await openFromCatalogue(page, language);
      await expectNoOverflow(page, `MA-45 ${language} opened`);
      await expectResult(page, language, sample, `MA-45 ${language}`);
      const at = `MA-45 ${language} with ✦`;
      await interpretUnequalLifeProjects(page, writes, { language, at }, sample, sampleFigures);
      await expectClaimsChange(page, writes, language);
      await writes.unchanged(`MA-45 ${language} edits`, () => expectRefusals(page, language));
    });
  }, 120_000);
}

sampleCase("zh", "red");
sampleCase("en", "green");
