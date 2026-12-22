// FAMA-82 (D1321) acceptance #9: the FA-40 teaching sample end to end in real Chrome over a
// demo-AI server, once in Chinese (red) and once in English (green). "Open FA-40" in the companies
// list, in FA's new group 公允价值计量 after FA-39's 企业合并 and before FA-37's 职工薪酬, lands on
// the fair value measurement with all seven inputs filled (no principal market) and no `sample`
// left in the address; the two markets' comparison matches the sample's, the measurement says
// market B, most advantageous, 23.00, and the claim is mostAdvantageousNotHighest. ✦ opens by
// Enter and its answer quotes 22.00, 21.00, 23.00, 24.00 and the claim verbatim; Esc returns focus
// to ✦. Market A as principal (a) says principalOverAdvantageous and ✦ then quotes 26.00, 24.00,
// 22.00 and 21.00; back to no principal market with TA 1 (c) says mostAdvantageous. TA 2 (d)
// leaves only the markets_tied text and blocks ✦ as out of scope: it stays in the Tab order with
// aria-disabled, its title and accessible description the same, and neither Enter nor a click
// asks the AI; clearing PB then names market B's price as missing. Every step checks the table in
// view under ✦ and no overflow. Nothing is written (D859).
import assert from "node:assert/strict";
import { test } from "vitest";
import type { Locator, Page } from "playwright";
import {
  type FairValueMeasurementContrast,
  fa40Contrasts,
  fa40FairValueMeasurement,
} from "@erp/core/textbook";
import { companyEn, companyZh } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectInView, expectNoOverflow } from "../support/ai-interpret-layout.ts";
import {
  claimSentence,
  comparisonTable,
  expectBlockedReason,
  expectFa40Inputs,
  expectFairValueMeasurement,
  expectRuleBreak,
  fieldReason,
  fillFa40,
  fvmTexts,
  opener,
} from "../support/fair-value-measurement-gui.ts";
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

const suite = walkthroughSuite("textbook-sample-fa40");
/** The sample list, opened from the FA-2 company. */
const companies = () => `${suite.address}/#/companies?company=${suite.hosts["FA-2"]}`;
const sample = fa40FairValueMeasurement;
const { principalA, cheaperA } = fa40Contrasts;
const CHAPTER = "公允价值计量";
const ROUTE = "#/fair-value-measurement";
const OPENER = ".fvm-head .ai-interpret-open";

/** The FA-40 row, in FA's 公允价值计量 group, sits between FA-39 and FA-37; its link opens the page. */
async function openFromCatalogue(page: Page, language: Language) {
  const company = language === "zh" ? companyZh : companyEn;
  await page.goto(companies());
  const title = page.locator("th.textbook-chapter-title", { hasText: new RegExp(`^${CHAPTER}$`) });
  const chapter = page.locator("tbody.textbook-chapter").filter({ has: title });
  const link = chapter.getByRole("link", { name: `${company["co.open"]} FA-40`, exact: true });
  await visible(link);
  const links = await page
    .getByRole("link")
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("aria-label") ?? ""));
  const [fa39, fa40, fa37] = ["FA-39", "FA-40", "FA-37"].map((id) =>
    links.findIndex((text) => text.endsWith(id)),
  );
  assert.ok(fa39 !== -1 && fa39 < (fa40 ?? -1), `FA-40 comes after FA-39: ${links}`);
  assert.ok((fa40 ?? -1) < (fa37 ?? -1), `FA-40 comes before FA-37: ${links}`);
  const section = chapter.locator(
    "xpath=preceding-sibling::tbody[contains(@class,'textbook-section')][1]",
  );
  const heading = (await section.textContent()) ?? "";
  assert.ok(heading.includes(company["tb.sectionFa"]), `FA-40 is listed under ${heading}`);
  await link.click();
  await page.waitForURL((url) => url.hash.startsWith(ROUTE) && !url.href.includes("sample="));
  await visible(comparisonTable(page, language));
  assert.ok(!page.url().includes("sample="), "FA-40: the address keeps no sample");
  await expectFa40Inputs(page, sample.inputs, "FA-40 opened");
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

/** ✦ by Enter: the answer quotes `amounts` and the case's claim; the comparison in view. */
async function interpretCase(
  page: Page,
  language: Language,
  writes: WriteGuard,
  {
    id,
    contrast,
    amounts,
  }: { id: string; contrast: FairValueMeasurementContrast; amounts: string[] },
) {
  const star = opener(page, language);
  await visible(star);
  assert.notEqual(await star.getAttribute("aria-disabled"), "true", `${id}: ✦ enabled`);
  const quotes = [...amounts.map(money), claimSentence(language, contrast)];
  const at = `${id} ${language} with ✦`;
  const whileOpen = async (panel: Locator) => {
    await expectInView(comparisonTable(page, language), panel, at);
    await expectNoOverflow(page, at);
  };
  const name = fvmTexts[language]["fvm.explain"];
  await interpretStatements(page, writes, id, quotes, name, whileOpen, language);
}

/** Step 4: market A as principal (a) with ✦'s answer, then no principal market with TA 1 (c). */
async function changeClaims(page: Page, language: Language, writes: WriteGuard) {
  await fillFa40(page, { principalMarket: "A" });
  await expectFairValueMeasurement(page, language, principalA, `FA-40 ${language} a`);
  await expectNoOverflow(page, `FA-40 ${language} a`);
  const amounts = ["26.00", "24.00", "22.00", "21.00"];
  await interpretCase(page, language, writes, { id: "FA-40 a", contrast: principalA, amounts });
  await fillFa40(page, { principalMarket: "none", transactionCostA: "1" });
  await expectFairValueMeasurement(page, language, cheaperA, `FA-40 ${language} c`);
  await expectNoOverflow(page, `FA-40 ${language} c`);
}

/** Step 5: TA 2 (d) breaks markets_tied, then PB cleared: ✦ blocked for each reason in turn. */
async function expectRefusals(page: Page, language: Language) {
  await fillFa40(page, { transactionCostA: "2" });
  await expectRuleBreak(page, language, "markets_tied", `FA-40 ${language} d`);
  const outOfScope = fvmTexts[language]["fvm.outOfScope"];
  await expectBlocked(page, language, outOfScope, `FA-40 ${language} d`);
  await fillFa40(page, { priceB: "" });
  const missing = fieldReason(language, "missing", "priceB");
  await expectBlocked(page, language, missing, `FA-40 ${language} PB cleared`);
}

function sampleCase(language: Language, theme: Theme) {
  const name = `textbook-sample-fa40-${language}`;
  test(`FA-40 from the sample list to ✦, changed claims and the refusals (${language}, ${theme})`, async () => {
    await runCase(suite.options(name, language, theme), async (page) => {
      const writes = suite.guard();
      await teachingOn(page, language, theme);
      await openFromCatalogue(page, language);
      await expectNoOverflow(page, `FA-40 ${language} opened`);
      await expectFairValueMeasurement(page, language, sample, `FA-40 ${language}`);
      const amounts = ["22.00", "21.00", "23.00", "24.00"];
      await interpretCase(page, language, writes, { id: "FA-40", contrast: sample, amounts });
      await changeClaims(page, language, writes);
      await writes.unchanged(`FA-40 ${language} refusals`, () => expectRefusals(page, language));
    });
  }, 120_000);
}

sampleCase("zh", "red");
sampleCase("en", "green");
