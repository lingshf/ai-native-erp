// FAMA-71 (D1285) acceptance #9: the MA-30 teaching sample end to end in real Chrome over a
// demo-AI server, once in Chinese (red) and once in English (green). "Open MA-30" in the companies
// list, under MA's chapter 债券、股票价值评估, lands on the bond valuation with all five inputs
// filled and no `sample` left in the address; the table shows I 80.00 to D 4.18 and the two claims
// say the bond is valued at a discount and is worth buying. ✦ opens by Enter and its answer quotes
// 924.18, 4.18, 620.92 and both claim sentences verbatim; Esc returns focus to ✦. n → 5.5 blocks
// ✦: it stays in the Tab order with aria-disabled, its title and accessible description "Fix
// “Term (years)” first.", and neither Enter nor a click asks the AI; with n back to 5, clearing M
// turns the reason into the missing face value. Nothing is written (D859).
import assert from "node:assert/strict";
import { test } from "vitest";
import type { Locator, Page } from "playwright";
import { ma30BondValuation } from "@erp/core/textbook";
import { companyEn, companyZh } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectInView, expectNoOverflow } from "../support/ai-interpret-layout.ts";
import {
  bvTexts,
  claimSentences,
  expectBlockedReason,
  expectMa30Inputs,
  expectValuation,
  field,
  fieldReason,
  opener,
  valuationTable,
} from "../support/bond-valuation-gui.ts";
import { accessibleDescription, interpretRequests } from "../support/interpret-blocked-gui.ts";
import { runCase, type Theme, visible } from "../support/business-events-gui.ts";
import { interpretStatements, tabTo } from "../support/textbook-walkthrough-keys.ts";
import {
  interpretPanel,
  money,
  teachingOn,
  type WriteGuard,
} from "../support/textbook-walkthrough.ts";
import { walkthroughSuite } from "../support/textbook-walkthrough-suite.ts";

const suite = walkthroughSuite("textbook-sample-ma30");
/** The sample list, opened from the MA-4 company. */
const companies = () => `${suite.address}/#/companies?company=${suite.hosts["MA-4"]}`;
const sample = ma30BondValuation;
const CHAPTER = "债券、股票价值评估";
const ROUTE = "#/management/bond-valuation";
const OPENER = ".bv-head .ai-interpret-open";

/** The MA-30 row sits in MA's 债券、股票价值评估 chapter; its link opens the filled page. */
async function openFromCatalogue(page: Page, language: Language) {
  const company = language === "zh" ? companyZh : companyEn;
  await page.goto(companies());
  const title = page.locator("th.textbook-chapter-title", { hasText: new RegExp(`^${CHAPTER}$`) });
  const chapter = page.locator("tbody.textbook-chapter").filter({ has: title });
  const link = chapter.getByRole("link", { name: `${company["co.open"]} MA-30`, exact: true });
  await visible(link);
  const section = chapter.locator(
    "xpath=preceding-sibling::tbody[contains(@class,'textbook-section')][1]",
  );
  const heading = (await section.textContent()) ?? "";
  assert.ok(heading.includes(company["tb.sectionMa"]), `MA-30 is listed under ${heading}`);
  await link.click();
  await page.waitForURL((url) => url.hash.startsWith(ROUTE) && !url.href.includes("sample="));
  await visible(valuationTable(page, language));
  assert.ok(!page.url().includes("sample="), "MA-30: the address keeps no sample");
  await expectMa30Inputs(page, sample.inputs, "MA-30 opened");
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

/** ✦ by Enter: the answer quotes V, D, PVM and both claims; the table stays clear of the panel. */
async function interpretSample(page: Page, language: Language, writes: WriteGuard) {
  const star = opener(page, language);
  await visible(star);
  assert.notEqual(await star.getAttribute("aria-disabled"), "true", "MA-30: ✦ enabled");
  const { expected } = sample;
  const amounts = [expected.bondValue, expected.valueLessPrice, expected.principalPresentValue];
  const quotes = [...amounts.map(money), ...claimSentences(language, sample)];
  const at = `MA-30 ${language} with ✦`;
  const whileOpen = async (panel: Locator) => {
    await expectInView(valuationTable(page, language), panel, at);
    await expectNoOverflow(page, at);
  };
  const name = bvTexts[language]["bv.explain"];
  await interpretStatements(page, writes, "MA-30", quotes, name, whileOpen, language);
}

/** n → 5.5, then n back to 5 and M cleared: no table, ✦ blocked naming each field in turn. */
async function expectRefusals(page: Page, language: Language) {
  await field(page, "years").fill("5.5");
  assert.equal(await valuationTable(page, language).count(), 0, "MA-30 n 5.5: no table");
  const fix = fieldReason(language, "fix", "years");
  await expectBlocked(page, language, fix, `MA-30 ${language} n 5.5`);
  await field(page, "years").fill("5");
  await field(page, "faceValue").fill("");
  const missing = fieldReason(language, "missing", "faceValue");
  await expectBlocked(page, language, missing, `MA-30 ${language} M cleared`);
}

function sampleCase(language: Language, theme: Theme) {
  const name = `textbook-sample-ma30-${language}`;
  test(`MA-30 from the sample list to ✦ and its refusals (${language}, ${theme})`, async () => {
    await runCase(suite.options(name, language, theme), async (page) => {
      const writes = suite.guard();
      await teachingOn(page, language, theme);
      await openFromCatalogue(page, language);
      await expectNoOverflow(page, `MA-30 ${language} opened`);
      await expectValuation(page, language, sample, `MA-30 ${language}`);
      await interpretSample(page, language, writes);
      await writes.unchanged(`MA-30 ${language} refusals`, () => expectRefusals(page, language));
    });
  }, 90_000);
}

sampleCase("zh", "red");
sampleCase("en", "green");
