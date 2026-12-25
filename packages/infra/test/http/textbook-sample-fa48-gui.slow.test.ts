// FAMA-98 (D1364) acceptance: the FA-48 teaching sample end to end in real Chrome over a demo-AI
// server, once in Chinese (red) and once in English (green). "Open FA-48" in the companies list,
// in FA's group 收入 right after FA-47, lands on the significant financing page with the timing
// deferred and all three numbers filled and no `sample` left in the address; the price table
// (1,210,000.00, price 1,000,000.00, component 210,000.00) and the year-by-year table (interest
// 100,000.00 to 1,100,000.00, then 110,000.00 to 1,210,000.00) match the sample's, with both
// claims, table 2's note and the rounding footnote. ✦ opens by Enter and its answer quotes the
// four amounts, the method sentence, both claims and the close sentence verbatim; Esc returns
// focus to ✦. Advance by arrow key with K 1,000,000 (a) prices 1,210,000.00 under the liability's
// headers and ✦ quotes it and "利息费用" / "interest expense"; the sample again with n 1 (b)
// drops table 2 and ✦ quotes "简化处理" / "a year or less"; again with r 0 (c) the price equals
// the consideration. The sample again with K cleared leaves no table and names K as missing; K
// back and n 2.5 (n3) names n to fix, with the whole-number hint, and ✦ keeps its place in the
// Tab order with aria-disabled while neither Enter nor a click asks the AI. Every step checks the
// price table in view under ✦ and no overflow. Nothing is written.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import { test } from "vitest";
import {
  fa48Contrasts,
  fa48SignificantFinancing,
  type SignificantFinancingContrast,
} from "@erp/core/textbook";
import { companyEn, companyZh } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectInView, expectNoOverflow } from "../support/ai-interpret-layout.ts";
import { runCase, type Theme, visible } from "../support/business-events-gui.ts";
import { accessibleDescription, interpretRequests } from "../support/interpret-blocked-gui.ts";
import {
  expectBlockedReason,
  expectFa48Inputs,
  expectSignificantFinancing,
  expectWholeHint,
  fieldReason,
  fillFa48,
  firstTable,
  opener,
  sampleButton,
  sfcTexts,
} from "../support/significant-financing-gui.ts";
import { answerSentences } from "../support/significant-financing-gui-cells.ts";
import { interpretStatements, tabTo } from "../support/textbook-walkthrough-keys.ts";
import {
  interpretPanel,
  money,
  teachingOn,
  type WriteGuard,
} from "../support/textbook-walkthrough.ts";
import { walkthroughSuite } from "../support/textbook-walkthrough-suite.ts";

const suite = walkthroughSuite("textbook-sample-fa48");
/** The sample list, opened from the FA-2 company. */
const companies = () => `${suite.address}/#/companies?company=${suite.hosts["FA-2"]}`;
const sample = fa48SignificantFinancing;
const { a, b, c } = fa48Contrasts;
const CHAPTER = "收入";
const ROUTE = "#/significant-financing";
const OPENER = ".sfc-head .ai-interpret-open";
/** The advance payment's interest (a) and the expedient (b), in each language's own words. */
const INTEREST_EXPENSE = { zh: "利息费用", en: "interest expense" } as const;
const EXPEDIENT = { zh: "简化处理", en: "a year or less" } as const;

/** The FA-48 row, in FA's 收入 group, comes right after FA-47; its link opens the page. */
async function openFromCatalogue(page: Page, language: Language) {
  const company = language === "zh" ? companyZh : companyEn;
  const openLabel = (id: string) => `${company["co.open"]} ${id}`;
  await page.goto(companies());
  const title = page.locator("th.textbook-chapter-title", { hasText: new RegExp(`^${CHAPTER}$`) });
  const chapter = page.locator("tbody.textbook-chapter").filter({ has: title });
  const link = chapter.getByRole("link", { name: openLabel("FA-48"), exact: true });
  await visible(link);
  await visible(chapter.getByRole("link", { name: openLabel("FA-47"), exact: true }));
  const opens = (
    await page
      .getByRole("link")
      .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("aria-label") ?? ""))
  ).filter((text) => text.startsWith(`${company["co.open"]} `));
  const [fa47, fa48] = ["FA-47", "FA-48"].map((id) => opens.indexOf(openLabel(id)));
  assert.ok(fa47 !== -1 && fa48 === (fa47 ?? -1) + 1, `FA-48 comes right after FA-47: ${opens}`);
  const section = chapter.locator(
    "xpath=preceding-sibling::tbody[contains(@class,'textbook-section')][1]",
  );
  const heading = (await section.textContent()) ?? "";
  assert.ok(heading.includes(company["tb.sectionFa"]), `FA-48 is listed under ${heading}`);
  await link.click();
  // The page cleans `sample` from the address after loading it: wait for that, never read it once.
  await page.waitForURL((url) => url.hash.startsWith(ROUTE) && !url.href.includes("sample="));
  await visible(firstTable(page, language));
  assert.ok(!page.url().includes("sample="), "FA-48: the address keeps no sample");
  await expectFa48Inputs(page, language, sample.inputs, "FA-48 opened");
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
  contrast: SignificantFinancingContrast;
  quotes?: string[];
  words?: string[];
};

/** ✦ by Enter: the answer quotes `quotes`, `words`, method, claims and close; table 1 in view. */
async function interpretCase(
  page: Page,
  language: Language,
  writes: WriteGuard,
  { id, contrast, quotes = [], words = [] }: Interpreted,
) {
  const star = opener(page, language);
  await visible(star);
  assert.notEqual(await star.getAttribute("aria-disabled"), "true", `${id}: ✦ enabled`);
  const at = `${id} ${language} with ✦`;
  const whileOpen = async (panel: Locator) => {
    await expectInView(firstTable(page, language), panel, at);
    await expectNoOverflow(page, at);
  };
  const said = [...quotes.map(money), ...words, ...answerSentences(language, contrast)];
  const name = sfcTexts[language]["sfc.explain"];
  await interpretStatements(page, writes, id, said, name, whileOpen, language);
}

/** Reloads the sample by its button and checks it is back, the timing deferred again. */
async function reloadSample(page: Page, language: Language, at: string) {
  await sampleButton(page, language).click();
  await expectFa48Inputs(page, language, sample.inputs, at);
  await expectSignificantFinancing(page, language, sample, at);
}

/** Steps 4–6: advance with K 1,000,000 (a), then the sample with n 1 (b) and with r 0 (c). */
async function changeClaims(page: Page, language: Language, writes: WriteGuard) {
  await fillFa48(page, language, { timing: "advance", consideration: "1000000" });
  await expectSignificantFinancing(page, language, a, `FA-48 ${language} a`);
  await expectNoOverflow(page, `FA-48 ${language} a`);
  const advance = { quotes: ["1210000.00"], words: [INTEREST_EXPENSE[language]] };
  await interpretCase(page, language, writes, { id: "FA-48 a", contrast: a, ...advance });
  await reloadSample(page, language, `FA-48 ${language} sample before b`);
  await fillFa48(page, language, { years: "1" });
  await expectSignificantFinancing(page, language, b, `FA-48 ${language} b`);
  await expectNoOverflow(page, `FA-48 ${language} b`);
  const expedient = { words: [EXPEDIENT[language]] };
  await interpretCase(page, language, writes, { id: "FA-48 b", contrast: b, ...expedient });
  await reloadSample(page, language, `FA-48 ${language} sample before c`);
  await fillFa48(page, language, { discountRate: "0" });
  await expectSignificantFinancing(page, language, c, `FA-48 ${language} c`);
  await expectNoOverflow(page, `FA-48 ${language} c`);
}

/** Steps 7–8: K cleared (missing), then K back and n 2.5 (n3) to fix. */
async function expectRefusals(page: Page, language: Language) {
  await reloadSample(page, language, `FA-48 ${language} sample before K cleared`);
  await fillFa48(page, language, { consideration: "" });
  const missing = fieldReason(language, "missing", "consideration");
  await expectBlocked(page, language, missing, `FA-48 ${language} K cleared`);
  await fillFa48(page, language, { consideration: "1210000", years: "2.5" });
  const at = `FA-48 ${language} n3`;
  await expectBlocked(page, language, fieldReason(language, "fix", "years"), at);
  await expectWholeHint(page, language, at);
}

function sampleCase(language: Language, theme: Theme) {
  const name = `textbook-sample-fa48-${language}`;
  const title = "FA-48 from the sample list to ✦, changed claims and the refusals";
  test(`${title} (${language}, ${theme})`, async () => {
    await runCase(suite.options(name, language, theme), async (page) => {
      const writes = suite.guard();
      await teachingOn(page, language, theme);
      await openFromCatalogue(page, language);
      await expectNoOverflow(page, `FA-48 ${language} opened`);
      await expectSignificantFinancing(page, language, sample, `FA-48 ${language}`);
      const quotes = ["1000000.00", "210000.00", "100000.00", "110000.00"];
      await interpretCase(page, language, writes, { id: "FA-48", contrast: sample, quotes });
      await changeClaims(page, language, writes);
      await writes.unchanged(`FA-48 ${language} refusals`, () => expectRefusals(page, language));
    });
  }, 120_000);
}

sampleCase("zh", "red");
sampleCase("en", "green");
