// FAMA-80 (D1316) acceptance #9: the MA-36 teaching sample end to end in real Chrome over a
// demo-AI server, once in Chinese (red) and once in English (green). "Open MA-36" in the companies
// list, the row after MA-29 in MA's 财务报表分析和财务预测 group, lands on the sustainable growth
// page with all five inputs filled and no `sample` left in the address; the table's three rates
// match the sample and the claim says retention alone can close the gap. ✦ opens by Enter and its
// answer quotes 20.00, 8.70, 53.57 and both sentences verbatim; Esc returns focus to ✦. gp → 8
// (a) is within; gp → 50 (b) cannot be closed by retention, and ✦ again quotes 166.67. PM 50 and
// b 100 (f) leave only the rule's text and block ✦ as out of scope: it stays in the Tab order with
// aria-disabled, its title and accessible description the same, and neither Enter nor a click
// asks the AI; from the sample again, clearing b names retention as missing and b → "40%" as to
// fix. Nothing is written (D859).
import assert from "node:assert/strict";
import { test } from "vitest";
import type { Locator, Page } from "playwright";
import {
  ma36Contrasts,
  ma36SustainableGrowth,
  type SustainableGrowthContrast,
} from "@erp/core/textbook";
import { companyEn, companyZh } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectInView, expectNoOverflow } from "../support/ai-interpret-layout.ts";
import {
  capacityTable,
  claimSentences,
  expectBlockedReason,
  expectGrowth,
  expectMa36Inputs,
  expectRuleBreak,
  field,
  fieldReason,
  fillMa36,
  opener,
  sampleButton,
  sgTexts,
} from "../support/sustainable-growth-gui.ts";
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

const suite = walkthroughSuite("textbook-sample-ma36");
/** The sample list, opened from the MA-4 company. */
const companies = () => `${suite.address}/#/companies?company=${suite.hosts["MA-4"]}`;
const sample = ma36SustainableGrowth;
const CHAPTER = "财务报表分析和财务预测";
const ROUTE = "#/management/sustainable-growth";
const OPENER = ".sg-head .ai-interpret-open";

/** MA-36 follows MA-29 in MA's 财务报表分析和财务预测 group; its link opens the filled page. */
async function openFromCatalogue(page: Page, language: Language) {
  const company = language === "zh" ? companyZh : companyEn;
  await page.goto(companies());
  const title = page.locator("th.textbook-chapter-title", { hasText: new RegExp(`^${CHAPTER}$`) });
  const chapter = page.locator("tbody.textbook-chapter").filter({ has: title });
  const open = `${company["co.open"]} MA-36`;
  const link = chapter.getByRole("link", { name: open, exact: true });
  await visible(link);
  const links = await chapter
    .getByRole("link")
    .evaluateAll((all) => all.map((a) => a.getAttribute("aria-label")));
  assert.deepEqual(
    links,
    [`${company["co.open"]} MA-29`, open, `${company["co.open"]} MA-41`],
    `MA-36 follows MA-29; MA-41 (FAMA-89) follows MA-36`,
  );
  const section = chapter.locator(
    "xpath=preceding-sibling::tbody[contains(@class,'textbook-section')][1]",
  );
  const heading = (await section.textContent()) ?? "";
  assert.ok(heading.includes(company["tb.sectionMa"]), `MA-36 is listed under ${heading}`);
  await link.click();
  await page.waitForURL((url) => url.hash.startsWith(ROUTE) && !url.href.includes("sample="));
  await visible(capacityTable(page, language));
  assert.ok(!page.url().includes("sample="), "MA-36: the address keeps no sample");
  await expectMa36Inputs(page, sample.inputs, "MA-36 opened");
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

/** ✦ by Enter: the answer quotes `rates` and both sentences of `growth`. */
async function interpretGrowth(
  page: Page,
  writes: WriteGuard,
  { language, at }: { language: Language; at: string },
  growth: SustainableGrowthContrast = sample,
) {
  const star = opener(page, language);
  await visible(star);
  assert.notEqual(await star.getAttribute("aria-disabled"), "true", `${at}: ✦ enabled`);
  const { expected } = growth;
  const rates = [expected.returnOnEquity, expected.sustainableGrowth, expected.requiredRetention];
  const quotes = [...rates.map(money), ...claimSentences(language, growth)];
  const whileOpen = async (panel: Locator) => {
    await expectInView(capacityTable(page, language), panel, at);
    await expectNoOverflow(page, at);
  };
  const name = sgTexts[language]["sg.explain"];
  await interpretStatements(page, writes, "MA-36", quotes, name, whileOpen, language);
}

/** Step 4: gp → 8 (a) is within; gp → 50 (b) cannot be closed, and ✦ quotes 166.67. */
async function expectClaimsChange(page: Page, writes: WriteGuard, language: Language) {
  await fillMa36(page, { plannedGrowth: "8" });
  await expectGrowth(page, language, ma36Contrasts.within, `MA-36 ${language} a`);
  await expectNoOverflow(page, `MA-36 ${language} a`);
  await fillMa36(page, { plannedGrowth: "50" });
  const at = `MA-36 ${language} b`;
  await expectGrowth(page, language, ma36Contrasts.cannotClose, at);
  await interpretGrowth(page, writes, { language, at }, ma36Contrasts.cannotClose);
}

/** Steps 5–6: PM 50 and b 100 (f) are out of scope; from the sample, b cleared then b "40%". */
async function expectRefusals(page: Page, language: Language) {
  await sampleButton(page, language).click();
  await fillMa36(page, { profitMargin: "50", retentionRatio: "100" });
  await expectRuleBreak(page, language, `MA-36 ${language} f`);
  const outOfScope = sgTexts[language]["sg.outOfScope"];
  await expectBlocked(page, language, outOfScope, `MA-36 ${language} f`);
  await sampleButton(page, language).click();
  await fillMa36(page, { retentionRatio: "" });
  const missing = fieldReason(language, "missing", "retentionRatio");
  await expectBlocked(page, language, missing, `MA-36 ${language} b cleared`);
  await field(page, "retentionRatio").fill("40%");
  const fix = fieldReason(language, "fix", "retentionRatio");
  await expectBlocked(page, language, fix, `MA-36 ${language} b 40%`);
}

function sampleCase(language: Language, theme: Theme) {
  const name = `textbook-sample-ma36-${language}`;
  test(`MA-36 from the sample list to ✦, changed claims and the refusals (${language}, ${theme})`, async () => {
    await runCase(suite.options(name, language, theme), async (page) => {
      const writes = suite.guard();
      await teachingOn(page, language, theme);
      await openFromCatalogue(page, language);
      await expectNoOverflow(page, `MA-36 ${language} opened`);
      await expectGrowth(page, language, sample, `MA-36 ${language}`);
      await interpretGrowth(page, writes, { language, at: `MA-36 ${language} with ✦` });
      await expectClaimsChange(page, writes, language);
      await writes.unchanged(`MA-36 ${language} edits`, () => expectRefusals(page, language));
    });
  }, 90_000);
}

sampleCase("zh", "red");
sampleCase("en", "green");
