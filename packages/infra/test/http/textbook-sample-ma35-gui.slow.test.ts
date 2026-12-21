// FAMA-78 (D1312) acceptance #9: the MA-35 teaching sample end to end in real Chrome over a
// demo-AI server, once in Chinese (red) and once in English (green). "Open MA-35" in the companies
// list, the only row of MA's 期权价值评估 group, lands on the option valuation with all five inputs
// filled and no `sample` left in the address; the three tables' eleven rows match the sample and
// the claims say the call is not in the money and has time value. ✦ opens by Enter and its answer
// quotes 6.45, 22.44, 0.4815, 0.5111, 6.65, both claim sentences and the detail sentence verbatim;
// Esc returns focus to ✦. K → 40 (a) puts the call in the money; r → 0 (b) leaves it no time
// value. r → 25 (x) leaves only the rule's text and blocks ✦ as out of scope: it stays in the Tab
// order with aria-disabled, its title and accessible description the same, and neither Enter nor a
// click asks the AI; with r back to 3, clearing K names the strike as missing and K → "62%" as to
// fix. Nothing is written (D859).
import assert from "node:assert/strict";
import { test } from "vitest";
import type { Locator, Page } from "playwright";
import { ma35Contrasts, ma35OptionValuation } from "@erp/core/textbook";
import { companyEn, companyZh } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectInView, expectNoOverflow } from "../support/ai-interpret-layout.ts";
import {
  claimSentences,
  expectBlockedReason,
  expectMa35Inputs,
  expectRuleBreak,
  expectValuation,
  field,
  fieldReason,
  fillMa35,
  opener,
  ovTexts,
  payoffsTable,
} from "../support/option-valuation-gui.ts";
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

const suite = walkthroughSuite("textbook-sample-ma35");
/** The sample list, opened from the MA-4 company. */
const companies = () => `${suite.address}/#/companies?company=${suite.hosts["MA-4"]}`;
const sample = ma35OptionValuation;
const CHAPTER = "期权价值评估";
const ROUTE = "#/management/option-valuation";
const OPENER = ".ov-head .ai-interpret-open";

/** The MA-35 row is the only one of MA's 期权价值评估 group; its link opens the filled page. */
async function openFromCatalogue(page: Page, language: Language) {
  const company = language === "zh" ? companyZh : companyEn;
  await page.goto(companies());
  const title = page.locator("th.textbook-chapter-title", { hasText: new RegExp(`^${CHAPTER}$`) });
  const chapter = page.locator("tbody.textbook-chapter").filter({ has: title });
  const open = `${company["co.open"]} MA-35`;
  const link = chapter.getByRole("link", { name: open, exact: true });
  await visible(link);
  const links = await chapter
    .getByRole("link")
    .evaluateAll((all) => all.map((a) => a.getAttribute("aria-label")));
  assert.deepEqual(links, [open], `MA-35 is the only row of ${CHAPTER}`);
  const section = chapter.locator(
    "xpath=preceding-sibling::tbody[contains(@class,'textbook-section')][1]",
  );
  const heading = (await section.textContent()) ?? "";
  assert.ok(heading.includes(company["tb.sectionMa"]), `MA-35 is listed under ${heading}`);
  await link.click();
  await page.waitForURL((url) => url.hash.startsWith(ROUTE) && !url.href.includes("sample="));
  await visible(payoffsTable(page, language));
  assert.ok(!page.url().includes("sample="), "MA-35: the address keeps no sample");
  await expectMa35Inputs(page, sample.inputs, "MA-35 opened");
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

/** ✦ by Enter: the answer quotes C, B, H, p, P and all three sentences. */
async function interpretSample(page: Page, language: Language, writes: WriteGuard) {
  const star = opener(page, language);
  await visible(star);
  assert.notEqual(await star.getAttribute("aria-disabled"), "true", "MA-35: ✦ enabled");
  const { expected } = sample;
  const quotes = [
    money(expected.callValue),
    money(expected.borrowing),
    expected.hedgeRatio,
    expected.upProbability,
    money(expected.putValue),
    ...claimSentences(language, sample),
  ];
  const at = `MA-35 ${language} with ✦`;
  const whileOpen = async (panel: Locator) => {
    await expectInView(payoffsTable(page, language), panel, at);
    await expectNoOverflow(page, at);
  };
  const name = ovTexts[language]["ov.explain"];
  await interpretStatements(page, writes, "MA-35", quotes, name, whileOpen, language);
}

/** Step 4: K → 40 (a) puts the call in the money; then r → 0 (b) leaves no time value. */
async function expectClaimsChange(page: Page, language: Language) {
  await fillMa35(page, { strikePrice: "40" });
  await expectValuation(page, language, ma35Contrasts.inTheMoney, `MA-35 ${language} a`);
  await expectNoOverflow(page, `MA-35 ${language} a`);
  await fillMa35(page, { riskFreeRate: "0" });
  await expectValuation(page, language, ma35Contrasts.noTimeValue, `MA-35 ${language} b`);
  await expectNoOverflow(page, `MA-35 ${language} b`);
}

/** Steps 5–6: r → 25 (x) is out of scope; r back to 3 and K cleared, then K "62%". */
async function expectRefusals(page: Page, language: Language) {
  await fillMa35(page, { riskFreeRate: "25" });
  await expectRuleBreak(page, language, `MA-35 ${language} x`);
  const outOfScope = ovTexts[language]["ov.outOfScope"];
  await expectBlocked(page, language, outOfScope, `MA-35 ${language} x`);
  await fillMa35(page, { riskFreeRate: "3", strikePrice: "" });
  const missing = fieldReason(language, "missing", "strikePrice");
  await expectBlocked(page, language, missing, `MA-35 ${language} K cleared`);
  await field(page, "strikePrice").fill("62%");
  const fix = fieldReason(language, "fix", "strikePrice");
  await expectBlocked(page, language, fix, `MA-35 ${language} K 62%`);
}

function sampleCase(language: Language, theme: Theme) {
  const name = `textbook-sample-ma35-${language}`;
  test(`MA-35 from the sample list to ✦, changed claims and the refusals (${language}, ${theme})`, async () => {
    await runCase(suite.options(name, language, theme), async (page) => {
      const writes = suite.guard();
      await teachingOn(page, language, theme);
      await openFromCatalogue(page, language);
      await expectNoOverflow(page, `MA-35 ${language} opened`);
      await expectValuation(page, language, sample, `MA-35 ${language}`);
      await interpretSample(page, language, writes);
      await writes.unchanged(`MA-35 ${language} edits`, async () => {
        await expectClaimsChange(page, language);
        await expectRefusals(page, language);
      });
    });
  }, 90_000);
}

sampleCase("zh", "red");
sampleCase("en", "green");
