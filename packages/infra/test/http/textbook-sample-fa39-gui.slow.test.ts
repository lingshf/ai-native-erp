// FAMA-79 (D1315) acceptance #9: the FA-39 teaching sample end to end in real Chrome over a
// demo-AI server, once in Chinese (red) and once in English (green). "Open FA-39" in the companies
// list, in FA's new group 企业合并 before FA-37's 职工薪酬, lands on the business combination with
// all six inputs filled (not under common control) and no `sample` left in the address; the cost
// table's five rows match the sample's, the entry has two lines and the two claims say not under
// common control and that the cost exceeds the share. ✦ opens by Enter and its answer quotes
// 9,000,000.00, 8,000,000.00, 1,000,000.00, 2,000,000.00 and both sentences verbatim; Esc returns
// focus to ✦. Common control (a) shows the initial-cost table and a four-line entry, ✦ then quoting
// 6,400,000.00, 2,600,000.00, 500,000.00 and 2,100,000.00; back to not under common control with
// C 7000000 (b) the cost does not exceed the share. Clearing V blocks ✦: it stays in the Tab order
// with aria-disabled, its title and accessible description the same, and neither Enter nor a
// click asks the AI; V "10%" names it to fix. Every step checks the table in view under ✦ and no
// overflow. Nothing is written (D859).
import assert from "node:assert/strict";
import { test } from "vitest";
import type { Locator, Page } from "playwright";
import {
  type BusinessCombinationContrast,
  fa39BusinessCombination,
  fa39Contrasts,
} from "@erp/core/textbook";
import { companyEn, companyZh } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectInView, expectNoOverflow } from "../support/ai-interpret-layout.ts";
import {
  bcmTexts,
  claimSentences,
  expectBlockedReason,
  expectBusinessCombination,
  expectFa39Inputs,
  fieldReason,
  fillFa39,
  measurementTable,
  opener,
} from "../support/business-combination-gui.ts";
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

const suite = walkthroughSuite("textbook-sample-fa39");
/** The sample list, opened from the FA-2 company. */
const companies = () => `${suite.address}/#/companies?company=${suite.hosts["FA-2"]}`;
const sample = fa39BusinessCombination;
const { common, bargain } = fa39Contrasts;
const CHAPTER = "企业合并";
const ROUTE = "#/business-combination";
const OPENER = ".bcm-head .ai-interpret-open";

/** The FA-39 row, in FA's 企业合并 group, comes before FA-37; its link opens the filled page. */
async function openFromCatalogue(page: Page, language: Language) {
  const company = language === "zh" ? companyZh : companyEn;
  await page.goto(companies());
  const title = page.locator("th.textbook-chapter-title", { hasText: new RegExp(`^${CHAPTER}$`) });
  const chapter = page.locator("tbody.textbook-chapter").filter({ has: title });
  const link = chapter.getByRole("link", { name: `${company["co.open"]} FA-39`, exact: true });
  await visible(link);
  const links = await page
    .getByRole("link")
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("aria-label") ?? ""));
  const order = ["FA-39", "FA-37"].map((id) => links.findIndex((text) => text.endsWith(id)));
  assert.ok(order[0] !== -1 && order[0] < (order[1] ?? -1), `FA-39 comes before FA-37: ${links}`);
  const section = chapter.locator(
    "xpath=preceding-sibling::tbody[contains(@class,'textbook-section')][1]",
  );
  const heading = (await section.textContent()) ?? "";
  assert.ok(heading.includes(company["tb.sectionFa"]), `FA-39 is listed under ${heading}`);
  await link.click();
  await page.waitForURL((url) => url.hash.startsWith(ROUTE) && !url.href.includes("sample="));
  await visible(measurementTable(page, language, sample));
  assert.ok(!page.url().includes("sample="), "FA-39: the address keeps no sample");
  await expectFa39Inputs(page, sample.inputs, "FA-39 opened");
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

/** ✦ by Enter: the answer quotes `amounts` and the case's two sentences; the table in view. */
async function interpretCase(
  page: Page,
  language: Language,
  writes: WriteGuard,
  { id, combination }: { id: string; combination: BusinessCombinationContrast },
) {
  const star = opener(page, language);
  await visible(star);
  assert.notEqual(await star.getAttribute("aria-disabled"), "true", `${id}: ✦ enabled`);
  const { expected } = combination;
  const amounts =
    expected.controlType === "nonCommon"
      ? [expected.fairShare, expected.goodwill, expected.nonControllingInterest]
      : [
          expected.bookShare,
          expected.difference,
          expected.premiumReduced,
          expected.retainedReduced,
        ];
  const paid = expected.controlType === "nonCommon" ? [combination.inputs.consideration] : [];
  const quotes = [
    ...[...paid, ...amounts].map((amount) => money(amount ?? "")),
    ...claimSentences(language, combination),
  ];
  const at = `${id} ${language} with ✦`;
  const whileOpen = async (panel: Locator) => {
    await expectInView(measurementTable(page, language, combination), panel, at);
    await expectNoOverflow(page, at);
  };
  const name = bcmTexts[language]["bcm.explain"];
  await interpretStatements(page, writes, id, quotes, name, whileOpen, language);
}

/** Step 4: common control (a) with ✦'s answer, then back with C 7000000 (b). */
async function changeClaims(page: Page, language: Language, writes: WriteGuard) {
  await fillFa39(page, { controlType: "common" });
  await expectBusinessCombination(page, language, common, `FA-39 ${language} a`);
  await expectNoOverflow(page, `FA-39 ${language} a`);
  await interpretCase(page, language, writes, { id: "FA-39 a", combination: common });
  await fillFa39(page, { controlType: "nonCommon", consideration: "7000000" });
  await expectBusinessCombination(page, language, bargain, `FA-39 ${language} b`);
  await expectNoOverflow(page, `FA-39 ${language} b`);
}

/** Step 5: V cleared, then V "10%": ✦ blocked for each reason in turn. */
async function expectRefusals(page: Page, language: Language) {
  await fillFa39(page, { fairNetAssets: "" });
  const missing = fieldReason(language, "missing", "fairNetAssets");
  await expectBlocked(page, language, missing, `FA-39 ${language} V cleared`);
  await fillFa39(page, { fairNetAssets: "10%" });
  const fix = fieldReason(language, "fix", "fairNetAssets");
  await expectBlocked(page, language, fix, `FA-39 ${language} V 10%`);
}

function sampleCase(language: Language, theme: Theme) {
  const name = `textbook-sample-fa39-${language}`;
  test(`FA-39 from the sample list to ✦ and its refusals (${language}, ${theme})`, async () => {
    await runCase(suite.options(name, language, theme), async (page) => {
      const writes = suite.guard();
      await teachingOn(page, language, theme);
      await openFromCatalogue(page, language);
      await expectNoOverflow(page, `FA-39 ${language} opened`);
      await expectBusinessCombination(page, language, sample, `FA-39 ${language}`);
      await interpretCase(page, language, writes, { id: "FA-39", combination: sample });
      await changeClaims(page, language, writes);
      await writes.unchanged(`FA-39 ${language} refusals`, () => expectRefusals(page, language));
    });
  }, 120_000);
}

sampleCase("zh", "red");
sampleCase("en", "green");
