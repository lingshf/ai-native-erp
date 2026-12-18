// FAMA-72 (D1290) acceptance #9: the MA-31 teaching sample end to end in real Chrome over a
// demo-AI server, once in Chinese (red) and once in English (green). "Open MA-31" in the companies
// list, under MA's chapter 债券、股票价值评估, lands on the stock valuation with all four inputs
// filled and no `sample` left in the address; the table shows D1 2.10 to D 2.00 and the two claims
// say the share is valued under the constant-growth model and is worth buying. ✦ opens by Enter
// and its answer quotes 42.00, 2.00, 2.10 and both claim sentences verbatim; Esc returns focus to
// ✦. g → 12 (n4) blocks ✦ as out of scope: it stays in the Tab order with aria-disabled, its
// title and accessible description the same, and neither Enter nor a click asks the AI; with g
// back to 5, rs → 100.01 names the required return. Nothing is written (D859).
import assert from "node:assert/strict";
import { test } from "vitest";
import type { Locator, Page } from "playwright";
import { ma31StockValuation } from "@erp/core/textbook";
import { companyEn, companyZh } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectInView, expectNoOverflow } from "../support/ai-interpret-layout.ts";
import {
  claimSentences,
  expectBlockedReason,
  expectMa31Inputs,
  expectRuleBreak,
  expectValuation,
  field,
  fieldReason,
  opener,
  svTexts,
  valuationTable,
} from "../support/stock-valuation-gui.ts";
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

const suite = walkthroughSuite("textbook-sample-ma31");
/** The sample list, opened from the MA-4 company. */
const companies = () => `${suite.address}/#/companies?company=${suite.hosts["MA-4"]}`;
const sample = ma31StockValuation;
const CHAPTER = "债券、股票价值评估";
const ROUTE = "#/management/stock-valuation";
const OPENER = ".sv-head .ai-interpret-open";

/** The MA-31 row sits in MA's 债券、股票价值评估 chapter; its link opens the filled page. */
async function openFromCatalogue(page: Page, language: Language) {
  const company = language === "zh" ? companyZh : companyEn;
  await page.goto(companies());
  const title = page.locator("th.textbook-chapter-title", { hasText: new RegExp(`^${CHAPTER}$`) });
  const chapter = page.locator("tbody.textbook-chapter").filter({ has: title });
  const link = chapter.getByRole("link", { name: `${company["co.open"]} MA-31`, exact: true });
  await visible(link);
  const section = chapter.locator(
    "xpath=preceding-sibling::tbody[contains(@class,'textbook-section')][1]",
  );
  const heading = (await section.textContent()) ?? "";
  assert.ok(heading.includes(company["tb.sectionMa"]), `MA-31 is listed under ${heading}`);
  await link.click();
  await page.waitForURL((url) => url.hash.startsWith(ROUTE) && !url.href.includes("sample="));
  await visible(valuationTable(page, language));
  assert.ok(!page.url().includes("sample="), "MA-31: the address keeps no sample");
  await expectMa31Inputs(page, sample.inputs, "MA-31 opened");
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

/** ✦ by Enter: the answer quotes V, D, D1 and both claims; the table stays clear of the panel. */
async function interpretSample(page: Page, language: Language, writes: WriteGuard) {
  const star = opener(page, language);
  await visible(star);
  assert.notEqual(await star.getAttribute("aria-disabled"), "true", "MA-31: ✦ enabled");
  const { expected } = sample;
  const amounts = [expected.shareValue, expected.valueLessPrice, expected.nextDividend];
  const quotes = [...amounts.map(money), ...claimSentences(language, sample)];
  const at = `MA-31 ${language} with ✦`;
  const whileOpen = async (panel: Locator) => {
    await expectInView(valuationTable(page, language), panel, at);
    await expectNoOverflow(page, at);
  };
  const name = svTexts[language]["sv.explain"];
  await interpretStatements(page, writes, "MA-31", quotes, name, whileOpen, language);
}

/** g → 12 (n4), then g back to 5 and rs → 100.01: ✦ blocked for each reason in turn. */
async function expectRefusals(page: Page, language: Language) {
  await field(page, "growthRate").fill("12");
  await expectRuleBreak(page, language, `MA-31 ${language} n4`);
  const outOfScope = svTexts[language]["sv.outOfScope"];
  await expectBlocked(page, language, outOfScope, `MA-31 ${language} n4`);
  await field(page, "growthRate").fill("5");
  await field(page, "requiredReturn").fill("100.01");
  const fix = fieldReason(language, "fix", "requiredReturn");
  await expectBlocked(page, language, fix, `MA-31 ${language} rs 100.01`);
}

function sampleCase(language: Language, theme: Theme) {
  const name = `textbook-sample-ma31-${language}`;
  test(`MA-31 from the sample list to ✦ and its refusals (${language}, ${theme})`, async () => {
    await runCase(suite.options(name, language, theme), async (page) => {
      const writes = suite.guard();
      await teachingOn(page, language, theme);
      await openFromCatalogue(page, language);
      await expectNoOverflow(page, `MA-31 ${language} opened`);
      await expectValuation(page, language, sample, `MA-31 ${language}`);
      await interpretSample(page, language, writes);
      await writes.unchanged(`MA-31 ${language} refusals`, () => expectRefusals(page, language));
    });
  }, 90_000);
}

sampleCase("zh", "red");
sampleCase("en", "green");
