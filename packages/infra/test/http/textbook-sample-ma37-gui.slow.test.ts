// FAMA-81 (D1319) acceptance #9: the MA-37 teaching sample end to end in real Chrome over a
// demo-AI server, once in Chinese (red) and once in English (green). "Open MA-37" in the companies
// list, the row after MA-26 in MA's 营运资本管理 group, lands on the short-term financing page
// with all five inputs filled and no `sample` left in the address; the table's three figures match
// the sample and the claim says to borrow and take the discount. ✦ opens by Enter and its answer
// quotes 36.73, 15.00 and both sentences verbatim; Esc returns focus to ✦. d → 1 and N → 60 (a)
// forgo the discount, and ✦ again quotes 7.27. N 10 (e) leaves only the rule's text and blocks ✦
// as out of scope: it stays in the Tab order with aria-disabled, its title and accessible
// description the same, and neither Enter nor a click asks the AI; from the sample again, clearing
// k names the compensating balance as missing and, k mended, r → "12%" names the loan rate as to
// fix. Nothing is written (D859).
import assert from "node:assert/strict";
import { test } from "vitest";
import type { Locator, Page } from "playwright";
import {
  ma37Contrasts,
  ma37ShortTermFinancing,
  type ShortTermFinancingContrast,
} from "@erp/core/textbook";
import { companyEn, companyZh } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectInView, expectNoOverflow } from "../support/ai-interpret-layout.ts";
import {
  claimSentences,
  comparisonTable,
  expectBlockedReason,
  expectComparison,
  expectMa37Inputs,
  expectRuleBreak,
  field,
  fieldReason,
  fillMa37,
  opener,
  sampleButton,
  stfTexts,
} from "../support/short-term-financing-gui.ts";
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

const suite = walkthroughSuite("textbook-sample-ma37");
/** The sample list, opened from the MA-4 company. */
const companies = () => `${suite.address}/#/companies?company=${suite.hosts["MA-4"]}`;
const sample = ma37ShortTermFinancing;
const CHAPTER = "营运资本管理";
const ROUTE = "#/management/short-term-financing";
const OPENER = ".stf-head .ai-interpret-open";

/** MA-37 follows MA-26 in MA's 营运资本管理 group; its link opens the filled page. */
async function openFromCatalogue(page: Page, language: Language) {
  const company = language === "zh" ? companyZh : companyEn;
  await page.goto(companies());
  const title = page.locator("th.textbook-chapter-title", { hasText: new RegExp(`^${CHAPTER}$`) });
  const chapter = page.locator("tbody.textbook-chapter").filter({ has: title });
  const open = `${company["co.open"]} MA-37`;
  const link = chapter.getByRole("link", { name: open, exact: true });
  await visible(link);
  const links = await chapter
    .getByRole("link")
    .evaluateAll((all) => all.map((a) => a.getAttribute("aria-label")));
  const at = links.indexOf(open);
  assert.equal(links[at - 1], `${company["co.open"]} MA-26`, `MA-37 follows MA-26: ${links}`);
  const section = chapter.locator(
    "xpath=preceding-sibling::tbody[contains(@class,'textbook-section')][1]",
  );
  const heading = (await section.textContent()) ?? "";
  assert.ok(heading.includes(company["tb.sectionMa"]), `MA-37 is listed under ${heading}`);
  await link.click();
  await page.waitForURL((url) => url.hash.startsWith(ROUTE) && !url.href.includes("sample="));
  await visible(comparisonTable(page, language));
  assert.ok(!page.url().includes("sample="), "MA-37: the address keeps no sample");
  await expectMa37Inputs(page, sample.inputs, "MA-37 opened");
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

/** ✦ by Enter: the answer quotes C, E and both sentences of `contrast`. */
async function interpretFinancing(
  page: Page,
  writes: WriteGuard,
  { language, at }: { language: Language; at: string },
  contrast: ShortTermFinancingContrast = sample,
) {
  const star = opener(page, language);
  await visible(star);
  assert.notEqual(await star.getAttribute("aria-disabled"), "true", `${at}: ✦ enabled`);
  const { expected } = contrast;
  const rates = [expected.forgoCost, expected.effectiveLoanRate];
  const quotes = [...rates.map(money), ...claimSentences(language, contrast)];
  const whileOpen = async (panel: Locator) => {
    await expectInView(comparisonTable(page, language), panel, at);
    await expectNoOverflow(page, at);
  };
  const name = stfTexts[language]["stf.explain"];
  await interpretStatements(page, writes, "MA-37", quotes, name, whileOpen, language);
}

/** Step 4: d → 1 and N → 60 (a) forgo the discount, and ✦ quotes 7.27. */
async function expectClaimsChange(page: Page, writes: WriteGuard, language: Language) {
  await fillMa37(page, { discountRate: "1", creditDays: "60" });
  const at = `MA-37 ${language} a`;
  await expectComparison(page, language, ma37Contrasts.forgo, at);
  await interpretFinancing(page, writes, { language, at }, ma37Contrasts.forgo);
}

/** Steps 5–6: N 10 (e) is out of scope; from the sample, k cleared, then k back and r "12%". */
async function expectRefusals(page: Page, language: Language) {
  await sampleButton(page, language).click();
  await fillMa37(page, { creditDays: "10" });
  await expectRuleBreak(page, language, `MA-37 ${language} e`);
  const outOfScope = stfTexts[language]["stf.outOfScope"];
  await expectBlocked(page, language, outOfScope, `MA-37 ${language} e`);
  await sampleButton(page, language).click();
  await fillMa37(page, { compensatingBalance: "" });
  const missing = fieldReason(language, "missing", "compensatingBalance");
  await expectBlocked(page, language, missing, `MA-37 ${language} k cleared`);
  await fillMa37(page, { compensatingBalance: sample.inputs.compensatingBalance });
  await field(page, "loanRate").fill("12%");
  const fix = fieldReason(language, "fix", "loanRate");
  await expectBlocked(page, language, fix, `MA-37 ${language} r 12%`);
}

function sampleCase(language: Language, theme: Theme) {
  const name = `textbook-sample-ma37-${language}`;
  test(`MA-37 from the sample list to ✦, changed claims and the refusals (${language}, ${theme})`, async () => {
    await runCase(suite.options(name, language, theme), async (page) => {
      const writes = suite.guard();
      await teachingOn(page, language, theme);
      await openFromCatalogue(page, language);
      await expectNoOverflow(page, `MA-37 ${language} opened`);
      await expectComparison(page, language, sample, `MA-37 ${language}`);
      await interpretFinancing(page, writes, { language, at: `MA-37 ${language} with ✦` });
      await expectClaimsChange(page, writes, language);
      await writes.unchanged(`MA-37 ${language} edits`, () => expectRefusals(page, language));
    });
  }, 90_000);
}

sampleCase("zh", "red");
sampleCase("en", "green");
