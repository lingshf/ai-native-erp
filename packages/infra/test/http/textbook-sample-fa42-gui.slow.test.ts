// FAMA-86 (D1331) acceptance #9: the FA-42 teaching sample end to end in real Chrome over a
// demo-AI server, once in Chinese (red) and once in English (green). "Open FA-42" in the companies
// list, in FA's group 长期股权投资 right after FA-12, lands on the equity-method-transition page
// with all ten inputs filled and no `sample` left in the address; the four tables match the
// sample's (disposal gain 600,000.00, remaining cost 4,000,000.00, adjusted carrying amount
// 4,760,000.00, investment income 800,000.00) and the claims are goodwill and gain. ✦ opens by
// Enter and its answer quotes 480,000.00, 200,000.00, 80,000.00, 4,760,000.00, 400,000.00,
// 600,000.00, 800,000.00 and both claims verbatim; Esc returns focus to ✦. FV0 11,000,000 (b)
// says bargain and ✦ then quotes 880,000.00, 5,160,000.00, 4,400,000.00 and the bargain claim;
// P 1,800,000 (h) says loss. pd 40.01 (r1) leaves only the remaining_below_influence text and
// blocks ✦ as out of scope: it stays in the Tab order with aria-disabled, its title and
// accessible description the same, and neither Enter nor a click asks the AI; clearing r then
// names it as missing. Every step checks the adjusted table in view under ✦ and no overflow.
// Nothing is written (D859).
import assert from "node:assert/strict";
import { test } from "vitest";
import type { Locator, Page } from "playwright";
import {
  type EquityMethodTransitionContrast,
  fa42Contrasts,
  fa42EquityMethodTransition,
} from "@erp/core/textbook";
import { companyEn, companyZh } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectInView, expectNoOverflow } from "../support/ai-interpret-layout.ts";
import {
  adjustedTable,
  claimSentences,
  emtTexts,
  expectBlockedReason,
  expectEquityMethodTransition,
  expectFa42Inputs,
  expectRuleBreak,
  fieldReason,
  fillFa42,
  opener,
} from "../support/equity-method-transition-gui.ts";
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

const suite = walkthroughSuite("textbook-sample-fa42");
/** The sample list, opened from the FA-2 company. */
const companies = () => `${suite.address}/#/companies?company=${suite.hosts["FA-2"]}`;
const sample = fa42EquityMethodTransition;
const { bargain, bargainLoss } = fa42Contrasts;
const CHAPTER = "长期股权投资";
const ROUTE = "#/equity-method-transition";
const OPENER = ".emt-head .ai-interpret-open";

/** The FA-42 row, in FA's 长期股权投资 group, comes right after FA-12; its link opens the page. */
async function openFromCatalogue(page: Page, language: Language) {
  const company = language === "zh" ? companyZh : companyEn;
  await page.goto(companies());
  const title = page.locator("th.textbook-chapter-title", { hasText: new RegExp(`^${CHAPTER}$`) });
  const chapter = page.locator("tbody.textbook-chapter").filter({ has: title });
  const link = chapter.getByRole("link", { name: `${company["co.open"]} FA-42`, exact: true });
  await visible(link);
  await visible(chapter.getByRole("link", { name: `${company["co.open"]} FA-12`, exact: true }));
  const opens = (
    await page
      .getByRole("link")
      .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("aria-label") ?? ""))
  ).filter((text) => text.startsWith(`${company["co.open"]} `));
  const [fa12, fa42] = ["FA-12", "FA-42"].map((id) => opens.indexOf(`${company["co.open"]} ${id}`));
  assert.ok(fa12 !== -1 && fa42 === (fa12 ?? -1) + 1, `FA-42 comes right after FA-12: ${opens}`);
  const section = chapter.locator(
    "xpath=preceding-sibling::tbody[contains(@class,'textbook-section')][1]",
  );
  const heading = (await section.textContent()) ?? "";
  assert.ok(heading.includes(company["tb.sectionFa"]), `FA-42 is listed under ${heading}`);
  await link.click();
  await page.waitForURL((url) => url.hash.startsWith(ROUTE) && !url.href.includes("sample="));
  await visible(adjustedTable(page, language));
  assert.ok(!page.url().includes("sample="), "FA-42: the address keeps no sample");
  await expectFa42Inputs(page, sample.inputs, "FA-42 opened");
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

/** ✦ by Enter: the answer quotes `amounts` and the case's claims; the adjusted table in view. */
async function interpretCase(
  page: Page,
  language: Language,
  writes: WriteGuard,
  {
    id,
    contrast,
    amounts,
  }: { id: string; contrast: EquityMethodTransitionContrast; amounts: string[] },
) {
  const star = opener(page, language);
  await visible(star);
  assert.notEqual(await star.getAttribute("aria-disabled"), "true", `${id}: ✦ enabled`);
  const quotes = [...amounts.map(money), ...claimSentences(language, contrast)];
  const at = `${id} ${language} with ✦`;
  const whileOpen = async (panel: Locator) => {
    await expectInView(adjustedTable(page, language), panel, at);
    await expectNoOverflow(page, at);
  };
  const name = emtTexts[language]["emt.explain"];
  await interpretStatements(page, writes, id, quotes, name, whileOpen, language);
}

/** Step 4: FV0 11,000,000 (b) with ✦'s answer, then P 1,800,000 (h). */
async function changeClaims(page: Page, language: Language, writes: WriteGuard) {
  await fillFa42(page, { acquisitionFairNetAssets: "11000000" });
  await expectEquityMethodTransition(page, language, bargain, `FA-42 ${language} b`);
  await expectNoOverflow(page, `FA-42 ${language} b`);
  const amounts = ["880000.00", "5160000.00", "4400000.00"];
  await interpretCase(page, language, writes, { id: "FA-42 b", contrast: bargain, amounts });
  await fillFa42(page, { disposalProceeds: "1800000" });
  await expectEquityMethodTransition(page, language, bargainLoss, `FA-42 ${language} h`);
  await expectNoOverflow(page, `FA-42 ${language} h`);
}

/** Step 5: pd 40.01 (r1) breaks remaining_below_influence, then r cleared: ✦ blocked for each. */
async function expectRefusals(page: Page, language: Language) {
  await fillFa42(page, { disposedPercent: "40.01" });
  await expectRuleBreak(page, language, "remaining_below_influence", `FA-42 ${language} r1`);
  const outOfScope = emtTexts[language]["emt.outOfScope"];
  await expectBlocked(page, language, outOfScope, `FA-42 ${language} r1`);
  await fillFa42(page, { reserveRate: "" });
  const missing = fieldReason(language, "missing", "reserveRate");
  await expectBlocked(page, language, missing, `FA-42 ${language} r cleared`);
}

function sampleCase(language: Language, theme: Theme) {
  const name = `textbook-sample-fa42-${language}`;
  test(`FA-42 from the sample list to ✦, changed claims and the refusals (${language}, ${theme})`, async () => {
    await runCase(suite.options(name, language, theme), async (page) => {
      const writes = suite.guard();
      await teachingOn(page, language, theme);
      await openFromCatalogue(page, language);
      await expectNoOverflow(page, `FA-42 ${language} opened`);
      await expectEquityMethodTransition(page, language, sample, `FA-42 ${language}`);
      const e = sample.expected;
      const amounts = [e.priorShare, e.currentShare, e.ociShare, e.adjustedCarryingAmount];
      amounts.push(e.costLessShare, e.disposalGain, e.investmentIncome);
      await interpretCase(page, language, writes, { id: "FA-42", contrast: sample, amounts });
      await changeClaims(page, language, writes);
      await writes.unchanged(`FA-42 ${language} refusals`, () => expectRefusals(page, language));
    });
  }, 120_000);
}

sampleCase("zh", "red");
sampleCase("en", "green");
