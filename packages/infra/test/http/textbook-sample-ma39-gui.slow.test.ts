// FAMA-85 (D1327) acceptance #9: the MA-39 teaching sample end to end in real Chrome over a
// demo-AI server, once in Chinese (red) and once in English (green). "Open MA-39" in the companies
// list, the row after MA-34 in MA's 长期筹资 group, lands on the convertible-bond page with all
// twelve inputs filled and no `sample` left in the address; the year table's nine rows and the
// cost table's four figures match the sample and the claims say the investor converts within the
// range. ✦ opens by Enter and its answer quotes 1,402.59, 13.14, 20.00 and the three sentences
// verbatim; Esc returns focus to ✦. g → 2 (b) is redeemed below the range and ✦ quotes 10.43;
// g back to 6 and R → 80 (c) is above it and ✦ quotes 20.67. n 5 (r1) leaves only the rule's text
// and blocks ✦ as out of scope: it stays in the Tab order with aria-disabled, its title and
// accessible description the same, and neither Enter nor a click asks the AI; n back to 10,
// clearing R names the conversion ratio as missing and, R mended, c → "10%" names the coupon rate
// as to fix. Nothing is written (D859).
import assert from "node:assert/strict";
import { test } from "vitest";
import type { Locator, Page } from "playwright";
import {
  type ConvertibleBondContrast,
  ma39Contrasts,
  ma39ConvertibleBond,
} from "@erp/core/textbook";
import { companyEn, companyZh } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectInView, expectNoOverflow } from "../support/ai-interpret-layout.ts";
import {
  claimSentences,
  costTable,
  cvbTexts,
  expectBlockedReason,
  expectMa39Inputs,
  expectResult,
  expectRuleBreak,
  field,
  fieldReason,
  fillMa39,
  opener,
  sampleButton,
  yearTable,
} from "../support/convertible-bond-gui.ts";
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

const suite = walkthroughSuite("textbook-sample-ma39");
/** The sample list, opened from the MA-4 company. */
const companies = () => `${suite.address}/#/companies?company=${suite.hosts["MA-4"]}`;
const sample = ma39ConvertibleBond;
const CHAPTER = "长期筹资";
const ROUTE = "#/management/convertible-bond";
const OPENER = ".cvb-head .ai-interpret-open";

/** MA-39 follows MA-34 in MA's 长期筹资 group; its link opens the filled page. */
async function openFromCatalogue(page: Page, language: Language) {
  const company = language === "zh" ? companyZh : companyEn;
  await page.goto(companies());
  const title = page.locator("th.textbook-chapter-title", { hasText: new RegExp(`^${CHAPTER}$`) });
  const chapter = page.locator("tbody.textbook-chapter").filter({ has: title });
  const open = `${company["co.open"]} MA-39`;
  const link = chapter.getByRole("link", { name: open, exact: true });
  await visible(link);
  const links = await chapter
    .getByRole("link")
    .evaluateAll((all) => all.map((a) => a.getAttribute("aria-label")));
  const at = links.indexOf(open);
  assert.equal(links[at - 1], `${company["co.open"]} MA-34`, `MA-39 follows MA-34: ${links}`);
  const section = chapter.locator(
    "xpath=preceding-sibling::tbody[contains(@class,'textbook-section')][1]",
  );
  const heading = (await section.textContent()) ?? "";
  assert.ok(heading.includes(company["tb.sectionMa"]), `MA-39 is listed under ${heading}`);
  await link.click();
  await page.waitForURL((url) => url.hash.startsWith(ROUTE) && !url.href.includes("sample="));
  await visible(yearTable(page, language));
  assert.ok(!page.url().includes("sample="), "MA-39: the address keeps no sample");
  await expectMa39Inputs(page, sample.inputs, "MA-39 opened");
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

/** ✦ by Enter: the answer quotes FV, the pre-tax cost, kp and the three sentences of `contrast`. */
async function interpretBond(
  page: Page,
  writes: WriteGuard,
  { language, at }: { language: Language; at: string },
  contrast: ConvertibleBondContrast = sample,
) {
  const star = opener(page, language);
  await visible(star);
  assert.notEqual(await star.getAttribute("aria-disabled"), "true", `${at}: ✦ enabled`);
  const { expected } = contrast;
  const figures = [
    money(expected.floorValueAtCall),
    expected.preTaxCost,
    expected.preTaxEquityCost,
  ];
  const quotes = [...figures, ...claimSentences(language, contrast)];
  const whileOpen = async (panel: Locator) => {
    await expectInView(costTable(page, language), panel, at);
    await expectNoOverflow(page, at);
  };
  const name = cvbTexts[language]["cvb.explain"];
  await interpretStatements(page, writes, "MA-39", quotes, name, whileOpen, language);
}

/** Step 4: g → 2 (b) is redeemed, quoting 10.43; g → 6 and R → 80 (c) is too high, 20.67. */
async function expectClaimsChange(page: Page, writes: WriteGuard, language: Language) {
  const changes = [
    [{ growthRate: "2" }, ma39Contrasts.redeemed, "b"],
    [{ growthRate: "6", conversionRatio: "80" }, ma39Contrasts.doubleRatio, "c"],
  ] as const;
  for (const [change, contrast, name] of changes) {
    await fillMa39(page, change);
    const at = `MA-39 ${language} ${name}`;
    await expectResult(page, language, { contrast }, at);
    await expectNoOverflow(page, at);
    await interpretBond(page, writes, { language, at }, contrast);
  }
}

/** Steps 5–6: n 5 (r1) is out of scope; n back to 10, R cleared, then R back and c "10%". */
async function expectRefusals(page: Page, language: Language) {
  await sampleButton(page, language).click();
  await fillMa39(page, { term: "5" });
  await expectRuleBreak(page, language, "call_after_term", `MA-39 ${language} r1`);
  const outOfScope = cvbTexts[language]["cvb.outOfScope"];
  await expectBlocked(page, language, outOfScope, `MA-39 ${language} r1`);
  await fillMa39(page, { term: sample.inputs.term, conversionRatio: "" });
  const missing = fieldReason(language, "missing", "conversionRatio");
  await expectBlocked(page, language, missing, `MA-39 ${language} R cleared`);
  await fillMa39(page, { conversionRatio: sample.inputs.conversionRatio });
  await field(page, "couponRate").fill("10%");
  const fix = fieldReason(language, "fix", "couponRate");
  await expectBlocked(page, language, fix, `MA-39 ${language} c 10%`);
}

function sampleCase(language: Language, theme: Theme) {
  const name = `textbook-sample-ma39-${language}`;
  test(`MA-39 from the sample list to ✦, changed claims and the refusals (${language}, ${theme})`, async () => {
    await runCase(suite.options(name, language, theme), async (page) => {
      const writes = suite.guard();
      await teachingOn(page, language, theme);
      await openFromCatalogue(page, language);
      await expectNoOverflow(page, `MA-39 ${language} opened`);
      const years = [...sample.years];
      await expectResult(page, language, { contrast: sample, years }, `MA-39 ${language}`);
      await interpretBond(page, writes, { language, at: `MA-39 ${language} with ✦` });
      await expectClaimsChange(page, writes, language);
      await writes.unchanged(`MA-39 ${language} edits`, () => expectRefusals(page, language));
    });
  }, 120_000);
}

sampleCase("zh", "red");
sampleCase("en", "green");
