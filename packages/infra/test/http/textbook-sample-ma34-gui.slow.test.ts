// FAMA-77 (D1311) acceptance #9: the MA-34 teaching sample end to end in real Chrome over a
// demo-AI server, once in Chinese (red) and once in English (green). "Open MA-34" in the companies
// list, the first row of MA's 长期筹资 group (MA-39 follows it, FAMA-85), lands on the
// lease-or-buy page with all eight inputs filled and no `sample` left in the address; the three
// tables' fifteen rows match the
// sample and the claims say leasing is better and no tax falls on the residual. ✦ opens by Enter
// and its answer quotes 53,382.00, 848,234.25, 901,616.25, 225,000.00, 4.9173, both claim
// sentences and the detail sentence verbatim; Esc returns focus to ✦. R → 400000 (d) turns both
// claims. n → 9 (x) breaks the whole-set rule: only its text, and ✦ blocked as out of scope.
// n back to 6 and L cleared blocks ✦ naming the rent: it stays in the Tab order with
// aria-disabled, its title and accessible description the same, and neither Enter nor a click
// asks the AI; L → "230000%" names it as to fix. Nothing is written (D859).
import assert from "node:assert/strict";
import { test } from "vitest";
import type { Locator, Page } from "playwright";
import { ma34Contrasts, ma34LeaseOrBuy } from "@erp/core/textbook";
import { companyEn, companyZh } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectInView, expectNoOverflow } from "../support/ai-interpret-layout.ts";
import {
  claimSentences,
  discountTable,
  expectBlockedReason,
  expectLeaseOrBuy,
  expectMa34Inputs,
  expectRuleBreak,
  field,
  fieldReason,
  lbTexts,
  opener,
} from "../support/lease-or-buy-gui.ts";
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

const suite = walkthroughSuite("textbook-sample-ma34");
/** The sample list, opened from the MA-4 company. */
const companies = () => `${suite.address}/#/companies?company=${suite.hosts["MA-4"]}`;
const sample = ma34LeaseOrBuy;
const CHAPTER = "长期筹资";
const ROUTE = "#/management/lease-or-buy";
const OPENER = ".lb-head .ai-interpret-open";

/** MA-34 opens MA's 长期筹资 group, MA-39 after it (FAMA-85); its link opens the filled page. */
async function openFromCatalogue(page: Page, language: Language) {
  const company = language === "zh" ? companyZh : companyEn;
  await page.goto(companies());
  const title = page.locator("th.textbook-chapter-title", { hasText: new RegExp(`^${CHAPTER}$`) });
  const chapter = page.locator("tbody.textbook-chapter").filter({ has: title });
  const open = `${company["co.open"]} MA-34`;
  const link = chapter.getByRole("link", { name: open, exact: true });
  await visible(link);
  const links = await chapter
    .getByRole("link")
    .evaluateAll((all) => all.map((a) => a.getAttribute("aria-label")));
  assert.deepEqual(links, [open, `${company["co.open"]} MA-39`], `MA-34 first in ${CHAPTER}`);
  await link.click();
  await page.waitForURL((url) => url.hash.startsWith(ROUTE) && !url.href.includes("sample="));
  await visible(discountTable(page, language));
  assert.ok(!page.url().includes("sample="), "MA-34: the address keeps no sample");
  await expectMa34Inputs(page, sample.inputs, "MA-34 opened");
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

/** ✦ by Enter: the answer quotes NAL, PVL, PC, RC, AF and all three sentences. */
async function interpretSample(page: Page, language: Language, writes: WriteGuard) {
  const star = opener(page, language);
  await visible(star);
  assert.notEqual(await star.getAttribute("aria-disabled"), "true", "MA-34: ✦ enabled");
  const { expected } = sample;
  const amounts = [
    expected.netAdvantageOfLeasing,
    expected.pvAfterTaxRent,
    expected.netCostOfBuying,
    expected.afterTaxResidual,
  ];
  const quotes = [
    ...amounts.map(money),
    expected.annuityFactor,
    ...claimSentences(language, sample),
  ];
  const at = `MA-34 ${language} with ✦`;
  const whileOpen = async (panel: Locator) => {
    await expectInView(discountTable(page, language), panel, at);
    await expectNoOverflow(page, at);
  };
  const name = lbTexts[language]["lb.explain"];
  await interpretStatements(page, writes, "MA-34", quotes, name, whileOpen, language);
}

/** Step 4: R → 400000 (d) turns leasing to not better and taxes the gain. */
async function expectClaimsChange(page: Page, language: Language) {
  await field(page, "residualProceeds").fill("400000");
  const at = `MA-34 ${language} d`;
  await expectLeaseOrBuy(page, language, ma34Contrasts.gain, at);
  await expectNoOverflow(page, at);
  await field(page, "residualProceeds").fill("200000");
}

/** Steps 5 and 6: n → 9 (x), then n back to 6 with L cleared, then L → "230000%". */
async function expectRefusals(page: Page, language: Language) {
  await field(page, "leaseTerm").fill("9");
  await expectRuleBreak(page, language, `MA-34 ${language} x`);
  const outOfScope = lbTexts[language]["lb.outOfScope"];
  await expectBlocked(page, language, outOfScope, `MA-34 ${language} x`);
  await field(page, "leaseTerm").fill("6");
  await field(page, "annualRent").fill("");
  const missing = fieldReason(language, "missing", "annualRent");
  await expectBlocked(page, language, missing, `MA-34 ${language} L cleared`);
  await field(page, "annualRent").fill("230000%");
  const fix = fieldReason(language, "fix", "annualRent");
  await expectBlocked(page, language, fix, `MA-34 ${language} L 230000%`);
}

function sampleCase(language: Language, theme: Theme) {
  const name = `textbook-sample-ma34-${language}`;
  test(`MA-34 from the sample list to ✦, changed claims and its refusals (${language}, ${theme})`, async () => {
    await runCase(suite.options(name, language, theme), async (page) => {
      const writes = suite.guard();
      await teachingOn(page, language, theme);
      await openFromCatalogue(page, language);
      await expectNoOverflow(page, `MA-34 ${language} opened`);
      await expectLeaseOrBuy(page, language, sample, `MA-34 ${language}`);
      await interpretSample(page, language, writes);
      await writes.unchanged(`MA-34 ${language} edits`, async () => {
        await expectClaimsChange(page, language);
        await expectRefusals(page, language);
      });
    });
  }, 90_000);
}

sampleCase("zh", "red");
sampleCase("en", "green");
