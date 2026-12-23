// FAMA-84 (D1326) acceptance #9: the FA-41 teaching sample end to end in real Chrome over a
// demo-AI server, once in Chinese (red) and once in English (green). "Open FA-41" in the companies
// list, in FA's group 职工薪酬 after FA-40 and before FA-37, lands on the defined benefit plan
// with all eight inputs filled and no `sample` left in the address; the three tables match the
// sample's, profit or loss 130.00, other comprehensive income −50.00, closing net liability
// 280.00, and the claim is loss. ✦ opens by Enter and its answer quotes 130.00, 10.00, 50.00,
// 40.00, 280.00 and the claim verbatim; Esc returns focus to ✦. Closing assets 930 (a) say gain
// and ✦ then quotes 10.00, 50.00, 220.00 and the claim; 920 (b) says none. 1,200 (d) leaves only
// the plan_surplus text and blocks ✦ as out of scope: it stays in the Tab order with
// aria-disabled, its title and accessible description the same, and neither Enter nor a click
// asks the AI; clearing service cost then names it as missing. Every step checks the obligation
// table in view under ✦ and no overflow. Nothing is written (D859).
import assert from "node:assert/strict";
import { test } from "vitest";
import type { Locator, Page } from "playwright";
import {
  type DefinedBenefitPlanContrast,
  fa41Contrasts,
  fa41DefinedBenefitPlan,
} from "@erp/core/textbook";
import { companyEn, companyZh } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectInView, expectNoOverflow } from "../support/ai-interpret-layout.ts";
import {
  claimSentence,
  dbpTexts,
  expectBlockedReason,
  expectDefinedBenefitPlan,
  expectFa41Inputs,
  expectRuleBreak,
  fieldReason,
  fillFa41,
  obligationTable,
  opener,
} from "../support/defined-benefit-plan-gui.ts";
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

const suite = walkthroughSuite("textbook-sample-fa41");
/** The sample list, opened from the FA-2 company. */
const companies = () => `${suite.address}/#/companies?company=${suite.hosts["FA-2"]}`;
const sample = fa41DefinedBenefitPlan;
const { gain, none } = fa41Contrasts;
const CHAPTER = "职工薪酬";
const ROUTE = "#/defined-benefit-plan";
const OPENER = ".dbp-head .ai-interpret-open";

/** The FA-41 row, in FA's 职工薪酬 group with FA-37, sits between FA-40 and FA-37; its link opens the page. */
async function openFromCatalogue(page: Page, language: Language) {
  const company = language === "zh" ? companyZh : companyEn;
  await page.goto(companies());
  const title = page.locator("th.textbook-chapter-title", { hasText: new RegExp(`^${CHAPTER}$`) });
  const chapter = page.locator("tbody.textbook-chapter").filter({ has: title });
  const link = chapter.getByRole("link", { name: `${company["co.open"]} FA-41`, exact: true });
  await visible(link);
  await visible(chapter.getByRole("link", { name: `${company["co.open"]} FA-37`, exact: true }));
  const links = await page
    .getByRole("link")
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("aria-label") ?? ""));
  const [fa40, fa41, fa37] = ["FA-40", "FA-41", "FA-37"].map((id) =>
    links.findIndex((text) => text.endsWith(id)),
  );
  assert.ok(fa40 !== -1 && fa40 < (fa41 ?? -1), `FA-41 comes after FA-40: ${links}`);
  assert.ok((fa41 ?? -1) < (fa37 ?? -1), `FA-41 comes before FA-37: ${links}`);
  const section = chapter.locator(
    "xpath=preceding-sibling::tbody[contains(@class,'textbook-section')][1]",
  );
  const heading = (await section.textContent()) ?? "";
  assert.ok(heading.includes(company["tb.sectionFa"]), `FA-41 is listed under ${heading}`);
  await link.click();
  await page.waitForURL((url) => url.hash.startsWith(ROUTE) && !url.href.includes("sample="));
  await visible(obligationTable(page, language));
  assert.ok(!page.url().includes("sample="), "FA-41: the address keeps no sample");
  await expectFa41Inputs(page, sample.inputs, "FA-41 opened");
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

/** ✦ by Enter: the answer quotes `amounts` and the case's claim; the obligation table in view. */
async function interpretCase(
  page: Page,
  language: Language,
  writes: WriteGuard,
  {
    id,
    contrast,
    amounts,
  }: { id: string; contrast: DefinedBenefitPlanContrast; amounts: string[] },
) {
  const star = opener(page, language);
  await visible(star);
  assert.notEqual(await star.getAttribute("aria-disabled"), "true", `${id}: ✦ enabled`);
  const quotes = [...amounts.map(money), claimSentence(language, contrast)];
  const at = `${id} ${language} with ✦`;
  const whileOpen = async (panel: Locator) => {
    await expectInView(obligationTable(page, language), panel, at);
    await expectNoOverflow(page, at);
  };
  const name = dbpTexts[language]["dbp.explain"];
  await interpretStatements(page, writes, id, quotes, name, whileOpen, language);
}

/** Step 4: closing assets 930 (a) with ✦'s answer, then 920 (b). */
async function changeClaims(page: Page, language: Language, writes: WriteGuard) {
  await fillFa41(page, { closingAssets: "930" });
  await expectDefinedBenefitPlan(page, language, gain, `FA-41 ${language} a`);
  await expectNoOverflow(page, `FA-41 ${language} a`);
  const amounts = ["10.00", "50.00", "220.00"];
  await interpretCase(page, language, writes, { id: "FA-41 a", contrast: gain, amounts });
  await fillFa41(page, { closingAssets: "920" });
  await expectDefinedBenefitPlan(page, language, none, `FA-41 ${language} b`);
  await expectNoOverflow(page, `FA-41 ${language} b`);
}

/** Step 5: closing assets 1,200 (d) breaks plan_surplus, then SC cleared: ✦ blocked for each. */
async function expectRefusals(page: Page, language: Language) {
  await fillFa41(page, { closingAssets: "1200" });
  await expectRuleBreak(page, language, "plan_surplus", `FA-41 ${language} d`);
  const outOfScope = dbpTexts[language]["dbp.outOfScope"];
  await expectBlocked(page, language, outOfScope, `FA-41 ${language} d`);
  await fillFa41(page, { currentServiceCost: "" });
  const missing = fieldReason(language, "missing", "currentServiceCost");
  await expectBlocked(page, language, missing, `FA-41 ${language} SC cleared`);
}

function sampleCase(language: Language, theme: Theme) {
  const name = `textbook-sample-fa41-${language}`;
  test(`FA-41 from the sample list to ✦, changed claims and the refusals (${language}, ${theme})`, async () => {
    await runCase(suite.options(name, language, theme), async (page) => {
      const writes = suite.guard();
      await teachingOn(page, language, theme);
      await openFromCatalogue(page, language);
      await expectNoOverflow(page, `FA-41 ${language} opened`);
      await expectDefinedBenefitPlan(page, language, sample, `FA-41 ${language}`);
      const amounts = ["130.00", "10.00", "50.00", "40.00", "280.00"];
      await interpretCase(page, language, writes, { id: "FA-41", contrast: sample, amounts });
      await changeClaims(page, language, writes);
      await writes.unchanged(`FA-41 ${language} refusals`, () => expectRefusals(page, language));
    });
  }, 120_000);
}

sampleCase("zh", "red");
sampleCase("en", "green");
