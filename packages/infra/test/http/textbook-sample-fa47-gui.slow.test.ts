// FAMA-96 (D1361) acceptance #9: the FA-47 teaching sample end to end in real Chrome over a
// demo-AI server, once in Chinese (red) and once in English (green). "Open FA-47" in the companies
// list, in FA's group 收入 right after FA-46, lands on the contract costs page with all eight
// inputs filled and no `sample` left in the address; the capitalisation table's six rows (assets
// 120,000.00 / 360,000.00, 2,000.00 / 6,000.00 a month, carrying 96,000.00 / 288,000.00) and the
// impairment test's six (384,000.00 against a difference of 300,000.00, impairment 84,000.00)
// match the sample's, the claims are capitalised and partial and the rounding footnote shows. ✦
// opens by Enter and its answer quotes 384,000.00, 300,000.00, 84,000.00, 2,000.00, the method
// sentence, both claims and the total sentence verbatim, with the teaching paragraph; Esc returns
// focus to ✦. E 1,000,000 (b) impairs all and ✦ quotes 384,000.00 and "全部计提减值" / "all of";
// the sample again with T 12 and m 6 (c) applies the expedient and ✦ quotes 145,000.00 and
// 180,000.00. The sample again with m 61 (x1) leaves only the elapsed_exceeds_period text and
// blocks ✦ as out of scope: it stays in the Tab order with aria-disabled, its title and
// accessible description the same, and neither Enter nor a click asks the AI; m back to 12 and R
// cleared names R as missing; R back and T 60.5 (n3) names T to fix, with the whole-number hint
// under it. Every step checks the capitalisation table in view under ✦ and no overflow. Nothing
// is written.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import { test } from "vitest";
import { type ContractCostsContrast, fa47ContractCosts, fa47Contrasts } from "@erp/core/textbook";
import { companyEn, companyZh } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectInView, expectNoOverflow } from "../support/ai-interpret-layout.ts";
import { runCase, type Theme, visible } from "../support/business-events-gui.ts";
import {
  ccsTexts,
  expectBlockedReason,
  expectContractCosts,
  expectFa47Inputs,
  expectRuleBreak,
  expectWholeHint,
  fieldReason,
  fillFa47,
  firstTable,
  opener,
  sampleButton,
} from "../support/contract-costs-gui.ts";
import {
  claimSentences,
  methodSentence,
  totalSentence,
} from "../support/contract-costs-gui-cells.ts";
import { accessibleDescription, interpretRequests } from "../support/interpret-blocked-gui.ts";
import { interpretStatements, tabTo } from "../support/textbook-walkthrough-keys.ts";
import {
  interpretPanel,
  money,
  teachingOn,
  type WriteGuard,
} from "../support/textbook-walkthrough.ts";
import { walkthroughSuite } from "../support/textbook-walkthrough-suite.ts";

const suite = walkthroughSuite("textbook-sample-fa47");
/** The sample list, opened from the FA-2 company. */
const companies = () => `${suite.address}/#/companies?company=${suite.hosts["FA-2"]}`;
const sample = fa47ContractCosts;
const { b, c } = fa47Contrasts;
const CHAPTER = "收入";
const ROUTE = "#/contract-costs";
const OPENER = ".ccs-head .ai-interpret-open";
/** The full impairment sentence's own words (case b). */
const ALL_IMPAIRED = { zh: "全部计提减值", en: "all of" } as const;

/** The FA-47 row, in FA's 收入 group, comes right after FA-46; its link opens the page. */
async function openFromCatalogue(page: Page, language: Language) {
  const company = language === "zh" ? companyZh : companyEn;
  const openLabel = (id: string) => `${company["co.open"]} ${id}`;
  await page.goto(companies());
  const title = page.locator("th.textbook-chapter-title", { hasText: new RegExp(`^${CHAPTER}$`) });
  const chapter = page.locator("tbody.textbook-chapter").filter({ has: title });
  const link = chapter.getByRole("link", { name: openLabel("FA-47"), exact: true });
  await visible(link);
  await visible(chapter.getByRole("link", { name: openLabel("FA-46"), exact: true }));
  const opens = (
    await page
      .getByRole("link")
      .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("aria-label") ?? ""))
  ).filter((text) => text.startsWith(`${company["co.open"]} `));
  const [fa46, fa47] = ["FA-46", "FA-47"].map((id) => opens.indexOf(openLabel(id)));
  assert.ok(fa46 !== -1 && fa47 === (fa46 ?? -1) + 1, `FA-47 comes right after FA-46: ${opens}`);
  const section = chapter.locator(
    "xpath=preceding-sibling::tbody[contains(@class,'textbook-section')][1]",
  );
  const heading = (await section.textContent()) ?? "";
  assert.ok(heading.includes(company["tb.sectionFa"]), `FA-47 is listed under ${heading}`);
  await link.click();
  // The page cleans `sample` from the address after loading it: wait for that, never read it once.
  await page.waitForURL((url) => url.hash.startsWith(ROUTE) && !url.href.includes("sample="));
  await visible(firstTable(page, language));
  assert.ok(!page.url().includes("sample="), "FA-47: the address keeps no sample");
  await expectFa47Inputs(page, sample.inputs, "FA-47 opened");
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

type Interpreted = {
  id: string;
  contrast: ContractCostsContrast;
  quotes: string[];
  words?: string[];
};

/** ✦ by Enter: the answer quotes `quotes`, `words`, method, claims and total; table 1 in view. */
async function interpretCase(
  page: Page,
  language: Language,
  writes: WriteGuard,
  { id, contrast, quotes, words = [] }: Interpreted,
) {
  const star = opener(page, language);
  await visible(star);
  assert.notEqual(await star.getAttribute("aria-disabled"), "true", `${id}: ✦ enabled`);
  const at = `${id} ${language} with ✦`;
  const whileOpen = async (panel: Locator) => {
    await expectInView(firstTable(page, language), panel, at);
    await expectNoOverflow(page, at);
  };
  const said = [
    ...quotes.map(money),
    ...words,
    methodSentence(language, contrast),
    ...claimSentences(language, contrast),
    totalSentence(language, contrast),
  ];
  const name = ccsTexts[language]["ccs.explain"];
  await interpretStatements(page, writes, id, said, name, whileOpen, language);
}

/** Reloads the sample by its button and checks it is back. */
async function reloadSample(page: Page, language: Language, at: string) {
  await sampleButton(page, language).click();
  await expectContractCosts(page, language, sample, at);
}

/** Step 4: E 1,000,000 (b) with ✦'s answer, then the sample with T 12 and m 6 (c). */
async function changeClaims(page: Page, language: Language, writes: WriteGuard) {
  await fillFa47(page, { costsToCome: "1000000" });
  await expectContractCosts(page, language, b, `FA-47 ${language} b`);
  await expectNoOverflow(page, `FA-47 ${language} b`);
  const full = { quotes: ["384000.00"], words: [ALL_IMPAIRED[language]] };
  await interpretCase(page, language, writes, { id: "FA-47 b", contrast: b, ...full });
  await reloadSample(page, language, `FA-47 ${language} sample before c`);
  await fillFa47(page, { amortisationMonths: "12", elapsedMonths: "6" });
  await expectContractCosts(page, language, c, `FA-47 ${language} c`);
  await expectNoOverflow(page, `FA-47 ${language} c`);
  const applied = ["145000.00", "180000.00"];
  await interpretCase(page, language, writes, { id: "FA-47 c", contrast: c, quotes: applied });
}

/** Steps 5–6: m 61 (x1) out of scope, then R cleared (missing), then T 60.5 (n3). */
async function expectRefusals(page: Page, language: Language) {
  await reloadSample(page, language, `FA-47 ${language} sample before x1`);
  await fillFa47(page, { elapsedMonths: "61" });
  await expectRuleBreak(page, language, "elapsed_exceeds_period", `FA-47 ${language} x1`);
  const outOfScope = ccsTexts[language]["ccs.outOfScope"];
  await expectBlocked(page, language, outOfScope, `FA-47 ${language} x1`);
  await fillFa47(page, { elapsedMonths: "12", remainingConsideration: "" });
  const missing = fieldReason(language, "missing", "remainingConsideration");
  await expectBlocked(page, language, missing, `FA-47 ${language} R cleared`);
  await fillFa47(page, { amortisationMonths: "60.5", remainingConsideration: "1000000" });
  const at = `FA-47 ${language} n3`;
  await expectBlocked(page, language, fieldReason(language, "fix", "amortisationMonths"), at);
  await expectWholeHint(page, language, "amortisationMonths", at);
}

function sampleCase(language: Language, theme: Theme) {
  const name = `textbook-sample-fa47-${language}`;
  const title = "FA-47 from the sample list to ✦, changed claims and the refusals";
  test(`${title} (${language}, ${theme})`, async () => {
    await runCase(suite.options(name, language, theme), async (page) => {
      const writes = suite.guard();
      await teachingOn(page, language, theme);
      await openFromCatalogue(page, language);
      await expectNoOverflow(page, `FA-47 ${language} opened`);
      await expectContractCosts(page, language, sample, `FA-47 ${language}`);
      const quotes = ["384000.00", "300000.00", "84000.00", "2000.00"];
      await interpretCase(page, language, writes, { id: "FA-47", contrast: sample, quotes });
      await changeClaims(page, language, writes);
      await writes.unchanged(`FA-47 ${language} refusals`, () => expectRefusals(page, language));
    });
  }, 120_000);
}

sampleCase("zh", "red");
sampleCase("en", "green");
