// FAMA-73 (D1299) acceptance #9: the MA-32 teaching sample end to end in real Chrome over a
// demo-AI server, once in Chinese (red) and once in English (green). "Open MA-32" in the companies
// list, alone in MA's new group 企业价值评估, lands on the enterprise valuation with all six inputs
// filled and no `sample` left in the address; the table's nine rows end at Q 11,347.10
// and the two claims say the terminal value dominates and the equity is positive. ✦ opens by
// Enter and its answer quotes 12,622.09, 1,725.01, 14,347.10, 11,347.10 and both claim sentences
// verbatim; Esc returns focus to ✦. g → 10 (n4) blocks ✦ as out of scope: it stays in the Tab
// order with aria-disabled, its title and accessible description the same, and neither Enter nor
// a click asks the AI; with g back to 5, clearing ND names the net debt. Nothing is written (D859).
import assert from "node:assert/strict";
import { test } from "vitest";
import type { Locator, Page } from "playwright";
import { ma32EnterpriseValuation } from "@erp/core/textbook";
import { companyEn, companyZh } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectInView, expectNoOverflow } from "../support/ai-interpret-layout.ts";
import {
  claimSentences,
  evTexts,
  expectBlockedReason,
  expectMa32Inputs,
  expectRuleBreak,
  expectValuation,
  field,
  fieldReason,
  opener,
  valuationTable,
} from "../support/enterprise-valuation-gui.ts";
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

const suite = walkthroughSuite("textbook-sample-ma32");
/** The sample list, opened from the MA-4 company. */
const companies = () => `${suite.address}/#/companies?company=${suite.hosts["MA-4"]}`;
const sample = ma32EnterpriseValuation;
const CHAPTER = "企业价值评估";
const ROUTE = "#/management/enterprise-valuation";
const OPENER = ".ev-head .ai-interpret-open";

/** The MA-32 row is the only one in MA's 企业价值评估 group; its link opens the filled page. */
async function openFromCatalogue(page: Page, language: Language) {
  const company = language === "zh" ? companyZh : companyEn;
  await page.goto(companies());
  const title = page.locator("th.textbook-chapter-title", { hasText: new RegExp(`^${CHAPTER}$`) });
  const chapter = page.locator("tbody.textbook-chapter").filter({ has: title });
  const link = chapter.getByRole("link", { name: `${company["co.open"]} MA-32`, exact: true });
  await visible(link);
  const section = chapter.locator(
    "xpath=preceding-sibling::tbody[contains(@class,'textbook-section')][1]",
  );
  const heading = (await section.textContent()) ?? "";
  assert.ok(heading.includes(company["tb.sectionMa"]), `MA-32 is listed under ${heading}`);
  await link.click();
  await page.waitForURL((url) => url.hash.startsWith(ROUTE) && !url.href.includes("sample="));
  await visible(valuationTable(page, language));
  assert.ok(!page.url().includes("sample="), "MA-32: the address keeps no sample");
  await expectMa32Inputs(page, sample.inputs, "MA-32 opened");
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

/** ✦ by Enter: the answer quotes PVTV, PVF, E, Q and both claims; the table clear of the panel. */
async function interpretSample(page: Page, language: Language, writes: WriteGuard) {
  const star = opener(page, language);
  await visible(star);
  assert.notEqual(await star.getAttribute("aria-disabled"), "true", "MA-32: ✦ enabled");
  const { expected } = sample;
  const amounts = [
    expected.terminalPresentValue,
    expected.forecastPresentValue,
    expected.entityValue,
    expected.equityValue,
  ];
  const quotes = [...amounts.map(money), ...claimSentences(language, sample)];
  const at = `MA-32 ${language} with ✦`;
  const whileOpen = async (panel: Locator) => {
    await expectInView(valuationTable(page, language), panel, at);
    await expectNoOverflow(page, at);
  };
  const name = evTexts[language]["ev.explain"];
  await interpretStatements(page, writes, "MA-32", quotes, name, whileOpen, language);
}

/** g → 10 (n4), then g back to 5 and ND cleared: ✦ blocked for each reason in turn. */
async function expectRefusals(page: Page, language: Language) {
  await field(page, "growthRate").fill("10");
  await expectRuleBreak(page, language, `MA-32 ${language} n4`);
  const outOfScope = evTexts[language]["ev.outOfScope"];
  await expectBlocked(page, language, outOfScope, `MA-32 ${language} n4`);
  await field(page, "growthRate").fill("5");
  await field(page, "netDebt").fill("");
  const missing = fieldReason(language, "missing", "netDebt");
  await expectBlocked(page, language, missing, `MA-32 ${language} ND cleared`);
}

function sampleCase(language: Language, theme: Theme) {
  const name = `textbook-sample-ma32-${language}`;
  test(`MA-32 from the sample list to ✦ and its refusals (${language}, ${theme})`, async () => {
    await runCase(suite.options(name, language, theme), async (page) => {
      const writes = suite.guard();
      await teachingOn(page, language, theme);
      await openFromCatalogue(page, language);
      await expectNoOverflow(page, `MA-32 ${language} opened`);
      await expectValuation(page, language, sample, `MA-32 ${language}`);
      await interpretSample(page, language, writes);
      await writes.unchanged(`MA-32 ${language} refusals`, () => expectRefusals(page, language));
    });
  }, 90_000);
}

sampleCase("zh", "red");
sampleCase("en", "green");
