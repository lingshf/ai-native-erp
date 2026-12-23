// FAMA-87 (D1332) acceptance #9: the MA-40 teaching sample end to end in real Chrome over a
// demo-AI server, once in Chinese (red) and once in English (green). "Open MA-40" in the companies
// list, the row after MA-6 in MA's 投资项目资本预算 group, lands on the project sensitivity page
// with all eight inputs filled and no `sample` left in the address; the NPV table's seven rows and
// the break-even and sensitivity tables match the sample, and the claims say unit variable cost
// is next and a 10% adverse change in price, volume or unit variable cost is fatal. ✦ opens by
// Enter and its answer quotes 82,341.62, 34.53, 97.10 and -20.72 and the four sentences verbatim;
// Esc returns focus to ✦. v → 45 (s1) turns both claims and ✦ quotes 508,805.13 and 3.07; v back
// to 60 and F → 100000 (s2) turns only the adverse claim and ✦ quotes 7.75. r 20 (x) leaves only
// the rule's text and blocks ✦ as out of scope: it stays in the Tab order with aria-disabled, its
// title and accessible description the same, and neither Enter nor a click asks the AI; r back to
// 10, clearing p names the price as missing and, p mended, T → "25%" (n3) names the tax rate as to
// fix. Nothing is written (D859).
import assert from "node:assert/strict";
import { test } from "vitest";
import type { Locator, Page } from "playwright";
import { ma40Contrasts, ma40ProjectSensitivity } from "@erp/core/textbook";
import { companyEn, companyZh } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectInView, expectNoOverflow } from "../support/ai-interpret-layout.ts";
import { runCase, type Theme, visible } from "../support/business-events-gui.ts";
import { accessibleDescription, interpretRequests } from "../support/interpret-blocked-gui.ts";
import {
  claimSentences,
  expectBlockedReason,
  expectMa40Inputs,
  expectResult,
  expectRuleBreak,
  fieldReason,
  fillMa40,
  type Ma40Case,
  opener,
  pjsTexts,
  resultTable,
  sampleButton,
} from "../support/project-sensitivity-gui.ts";
import { interpretStatements, tabTo } from "../support/textbook-walkthrough-keys.ts";
import {
  interpretPanel,
  money,
  teachingOn,
  type WriteGuard,
} from "../support/textbook-walkthrough.ts";
import { walkthroughSuite } from "../support/textbook-walkthrough-suite.ts";

const suite = walkthroughSuite("textbook-sample-ma40");
/** The sample list, opened from the MA-4 company. */
const companies = () => `${suite.address}/#/companies?company=${suite.hosts["MA-4"]}`;
const sample = ma40ProjectSensitivity;
const { lowerCost, lowerFixedCost } = ma40Contrasts;
const CHAPTER = "投资项目资本预算";
const ROUTE = "#/management/project-sensitivity";
const OPENER = ".pjs-head .ai-interpret-open";

/** MA-40 follows MA-6 in MA's 投资项目资本预算 group; its link opens the filled page. */
async function openFromCatalogue(page: Page, language: Language) {
  const company = language === "zh" ? companyZh : companyEn;
  await page.goto(companies());
  const title = page.locator("th.textbook-chapter-title", { hasText: new RegExp(`^${CHAPTER}$`) });
  const chapter = page.locator("tbody.textbook-chapter").filter({ has: title });
  const open = `${company["co.open"]} MA-40`;
  const link = chapter.getByRole("link", { name: open, exact: true });
  await visible(link);
  const links = await chapter
    .getByRole("link")
    .evaluateAll((all) => all.map((a) => a.getAttribute("aria-label")));
  const at = links.indexOf(open);
  assert.equal(links[at - 1], `${company["co.open"]} MA-6`, `MA-40 follows MA-6: ${links}`);
  const section = chapter.locator(
    "xpath=preceding-sibling::tbody[contains(@class,'textbook-section')][1]",
  );
  const heading = (await section.textContent()) ?? "";
  assert.ok(heading.includes(company["tb.sectionMa"]), `MA-40 is listed under ${heading}`);
  await link.click();
  await page.waitForURL((url) => url.hash.startsWith(ROUTE) && !url.href.includes("sample="));
  await visible(resultTable(page, language, "pjs.npv"));
  assert.ok(!page.url().includes("sample="), "MA-40: the address keeps no sample");
  await expectMa40Inputs(page, sample.inputs, "MA-40 opened");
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

/** ✦ by Enter: the answer quotes `figures` and the sentences of `contrast` verbatim. */
async function interpretProject(
  page: Page,
  writes: WriteGuard,
  { language, at }: { language: Language; at: string },
  contrast: Ma40Case,
  figures: readonly string[],
) {
  const star = opener(page, language);
  await visible(star);
  assert.notEqual(await star.getAttribute("aria-disabled"), "true", `${at}: ✦ enabled`);
  const quotes = [...figures, ...claimSentences(language, contrast)];
  const whileOpen = async (panel: Locator) => {
    await expectInView(resultTable(page, language, "pjs.sensitivity"), panel, at);
    await expectNoOverflow(page, at);
  };
  const name = pjsTexts[language]["pjs.explain"];
  await interpretStatements(page, writes, "MA-40", quotes, name, whileOpen, language);
}

/** The sample's quotes: NPV, the price coefficient and break-even, and unit variable cost's. */
const { expected, variables } = sample;
const sampleFigures = [
  money(expected.netPresentValue),
  expected.coefficients.price,
  money(variables.price.breakEven),
  expected.coefficients.unitVariableCost,
];

/** Step 4: v → 45 (s1) quotes NPV and 3.07; v → 60 and F → 100000 (s2) quotes 7.75. */
async function expectClaimsChange(page: Page, writes: WriteGuard, language: Language) {
  const changes = [
    [
      { unitVariableCost: "45" },
      lowerCost,
      "s1",
      [money(lowerCost.expected.netPresentValue), lowerCost.expected.coefficients.volume],
    ],
    [
      { unitVariableCost: sample.inputs.unitVariableCost, fixedCost: "100000" },
      lowerFixedCost,
      "s2",
      [lowerFixedCost.expected.coefficients.price],
    ],
  ] as const;
  for (const [change, contrast, name, figures] of changes) {
    await fillMa40(page, change);
    const at = `MA-40 ${language} ${name}`;
    await expectResult(page, language, contrast, at);
    await expectNoOverflow(page, at);
    await interpretProject(page, writes, { language, at }, contrast, figures);
  }
}

/** Steps 5–6: r 20 (x) is out of scope; r back to 10, p cleared, then p back and T "25%". */
async function expectRefusals(page: Page, language: Language) {
  await sampleButton(page, language).click();
  await fillMa40(page, { discountRate: "20" });
  await expectRuleBreak(page, language, "npv_not_positive", `MA-40 ${language} x`);
  const outOfScope = pjsTexts[language]["pjs.outOfScope"];
  await expectBlocked(page, language, outOfScope, `MA-40 ${language} x`);
  await fillMa40(page, { discountRate: sample.inputs.discountRate, price: "" });
  const missing = fieldReason(language, "missing", "price");
  await expectBlocked(page, language, missing, `MA-40 ${language} p cleared`);
  await fillMa40(page, { price: sample.inputs.price, taxRate: "25%" });
  const fix = fieldReason(language, "fix", "taxRate");
  await expectBlocked(page, language, fix, `MA-40 ${language} n3`);
}

function sampleCase(language: Language, theme: Theme) {
  const name = `textbook-sample-ma40-${language}`;
  test(`MA-40 from the sample list to ✦, changed claims and the refusals (${language}, ${theme})`, async () => {
    await runCase(suite.options(name, language, theme), async (page) => {
      const writes = suite.guard();
      await teachingOn(page, language, theme);
      await openFromCatalogue(page, language);
      await expectNoOverflow(page, `MA-40 ${language} opened`);
      await expectResult(page, language, sample, `MA-40 ${language}`);
      const at = `MA-40 ${language} with ✦`;
      await interpretProject(page, writes, { language, at }, sample, sampleFigures);
      await expectClaimsChange(page, writes, language);
      await writes.unchanged(`MA-40 ${language} edits`, () => expectRefusals(page, language));
    });
  }, 120_000);
}

sampleCase("zh", "red");
sampleCase("en", "green");
