// FAMA-83 (D1322) acceptance #9: the MA-38 teaching sample end to end in real Chrome over a
// demo-AI server, once in Chinese (red) and once in English (green). "Open MA-38" in the companies
// list, the only row of MA's new 价值评估基础 group, lands on the portfolio-risk page with all six
// inputs filled and no `sample` left in the address; the table's four figures match the sample,
// with the method sentence and the claim that part of the risk is spread. ✦ opens by Enter and
// its answer quotes 14.00, 12.65, 16.00 and both sentences verbatim; Esc returns focus to ✦.
// ρ → -1 (b) falls below the lower security, and ✦ again quotes 4.00; ρ → 1 (a) spreads no risk.
// From the sample again, clearing sB names B's standard deviation as missing: ✦ stays in the Tab
// order with aria-disabled, its title and accessible description the same, and neither Enter nor
// a click asks the AI; sB mended, w → "50%" names the share in A as to fix, and, w mended,
// ρ → "1.01" names the correlation. Nothing is written (D859).
import assert from "node:assert/strict";
import { test } from "vitest";
import type { Locator, Page } from "playwright";
import { ma38Contrasts, ma38PortfolioRisk, type PortfolioRiskContrast } from "@erp/core/textbook";
import { companyEn, companyZh } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectInView, expectNoOverflow } from "../support/ai-interpret-layout.ts";
import {
  claimSentences,
  expectBlockedReason,
  expectMa38Inputs,
  expectPortfolio,
  field,
  fieldReason,
  fillMa38,
  opener,
  portfolioTable,
  ptfTexts,
  sampleButton,
} from "../support/portfolio-risk-gui.ts";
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

const suite = walkthroughSuite("textbook-sample-ma38");
/** The sample list, opened from the MA-4 company. */
const companies = () => `${suite.address}/#/companies?company=${suite.hosts["MA-4"]}`;
const sample = ma38PortfolioRisk;
const CHAPTER = "价值评估基础";
const ROUTE = "#/management/portfolio-risk";
const OPENER = ".ptf-head .ai-interpret-open";

/** MA-38 is the only row of its own group in MA's section; its link opens the filled page. */
async function openFromCatalogue(page: Page, language: Language) {
  const company = language === "zh" ? companyZh : companyEn;
  await page.goto(companies());
  const title = page.locator("th.textbook-chapter-title", { hasText: new RegExp(`^${CHAPTER}$`) });
  const chapter = page.locator("tbody.textbook-chapter").filter({ has: title });
  const open = `${company["co.open"]} MA-38`;
  const link = chapter.getByRole("link", { name: open, exact: true });
  await visible(link);
  const links = await chapter
    .getByRole("link")
    .evaluateAll((all) => all.map((a) => a.getAttribute("aria-label")));
  assert.deepEqual(links, [open], `MA-38 is the only row of ${CHAPTER}: ${links}`);
  const section = chapter.locator(
    "xpath=preceding-sibling::tbody[contains(@class,'textbook-section')][1]",
  );
  const heading = (await section.textContent()) ?? "";
  assert.ok(heading.includes(company["tb.sectionMa"]), `MA-38 is listed under ${heading}`);
  await link.click();
  await page.waitForURL((url) => url.hash.startsWith(ROUTE) && !url.href.includes("sample="));
  await visible(portfolioTable(page, language));
  assert.ok(!page.url().includes("sample="), "MA-38: the address keeps no sample");
  await expectMa38Inputs(page, sample.inputs, "MA-38 opened");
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

/** ✦ by Enter: the answer quotes the figures `quoted` and both sentences of `contrast`. */
async function interpretPortfolio(
  page: Page,
  writes: WriteGuard,
  { language, at }: { language: Language; at: string },
  contrast: PortfolioRiskContrast,
  quoted: readonly string[],
) {
  const star = opener(page, language);
  await visible(star);
  assert.notEqual(await star.getAttribute("aria-disabled"), "true", `${at}: ✦ enabled`);
  const quotes = [...quoted.map(money), ...claimSentences(language, contrast)];
  const whileOpen = async (panel: Locator) => {
    await expectInView(portfolioTable(page, language), panel, at);
    await expectNoOverflow(page, at);
  };
  const name = ptfTexts[language]["ptf.explain"];
  await interpretStatements(page, writes, "MA-38", quotes, name, whileOpen, language);
}

/** Step 4: ρ → -1 (b) falls below the lower security and ✦ quotes 4.00; ρ → 1 (a) spreads none. */
async function expectClaimsChange(page: Page, writes: WriteGuard, language: Language) {
  await fillMa38(page, { correlation: "-1" });
  const b = `MA-38 ${language} b`;
  const { opposite, perfect } = ma38Contrasts;
  await expectPortfolio(page, language, opposite, b);
  await expectNoOverflow(page, b);
  await interpretPortfolio(page, writes, { language, at: b }, opposite, [
    opposite.expected.portfolioStdDev,
  ]);
  await fillMa38(page, { correlation: "1" });
  const a = `MA-38 ${language} a`;
  await expectPortfolio(page, language, perfect, a);
  await expectNoOverflow(page, a);
}

/** Steps 5–6: from the sample, sB cleared; sB back and w "50%"; w back and ρ "1.01". */
async function expectRefusals(page: Page, language: Language) {
  await sampleButton(page, language).click();
  await expectPortfolio(page, language, sample, `MA-38 ${language} reloaded`);
  await fillMa38(page, { stdDevB: "" });
  const missing = fieldReason(language, "missing", "stdDevB");
  await expectBlocked(page, language, missing, `MA-38 ${language} sB cleared`);
  await fillMa38(page, { stdDevB: sample.inputs.stdDevB });
  await field(page, "weightA").fill("50%");
  const share = fieldReason(language, "fix", "weightA");
  await expectBlocked(page, language, share, `MA-38 ${language} w 50%`);
  await fillMa38(page, { weightA: sample.inputs.weightA });
  await field(page, "correlation").fill("1.01");
  const correlation = fieldReason(language, "fix", "correlation");
  await expectBlocked(page, language, correlation, `MA-38 ${language} ρ 1.01`);
}

function sampleCase(language: Language, theme: Theme) {
  const name = `textbook-sample-ma38-${language}`;
  test(`MA-38 from the sample list to ✦, changed claims and the refusals (${language}, ${theme})`, async () => {
    await runCase(suite.options(name, language, theme), async (page) => {
      const writes = suite.guard();
      await teachingOn(page, language, theme);
      await openFromCatalogue(page, language);
      await expectNoOverflow(page, `MA-38 ${language} opened`);
      await expectPortfolio(page, language, sample, `MA-38 ${language}`);
      const { portfolioReturn, portfolioStdDev, weightedStdDev } = sample.expected;
      await interpretPortfolio(page, writes, { language, at: `MA-38 ${language} with ✦` }, sample, [
        portfolioReturn,
        portfolioStdDev,
        weightedStdDev,
      ]);
      await expectClaimsChange(page, writes, language);
      await writes.unchanged(`MA-38 ${language} edits`, () => expectRefusals(page, language));
    });
  }, 90_000);
}

sampleCase("zh", "red");
sampleCase("en", "green");
