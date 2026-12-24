// FAMA-94 (D1352) acceptance #9: the FA-46 teaching sample end to end in real Chrome over a
// demo-AI server, once in Chinese (red) and once in English (green). "Open FA-46" in the companies
// list, in FA's group 收入 right after FA-45, lands on the sales-with-right-of-return page with all
// six inputs filled and no `sample` left in the address; the refund table's five rows (500,000.00
// / 400,000.00 at sale, −125,000.00 / −100,000.00 at the balance sheet date, 75,000.00 /
// 60,000.00 left) and the revenue table's four (cumulative 2,200,000.00 / 1,760,000.00) match the
// sample's, the claims are lower and fewer and the rounding footnote shows. ✦ opens by Enter and
// its answer quotes 500,000.00, 2,000,000.00, 125,000.00, 75,000.00, 2,200,000.00, the method
// sentence, both claims and the cumulative sentence verbatim; Esc returns focus to ✦. k 900 (b)
// says more and ✦ quotes 450,000.00 and 2,050,000.00; the sample again with r1 25 (f) says higher
// and ✦ quotes 625,000.00 and 325,000.00. The sample again with k 5,001 (x1) leaves only the
// returned_exceeds_sold text and blocks ✦ as out of scope: it stays in the Tab order with
// aria-disabled, its title and accessible description the same, and neither Enter nor a click
// asks the AI; k back to 600 and r1 cleared names r1 as missing; r1 back and n 5000.5 (n3) names n
// to fix, with the whole-number hint under it. Every step checks the refund table in view under ✦
// and no overflow. Nothing is written.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import { test } from "vitest";
import {
  fa46Contrasts,
  fa46SalesWithRightOfReturn,
  type SalesWithRightOfReturnContrast,
} from "@erp/core/textbook";
import { companyEn, companyZh } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectInView, expectNoOverflow } from "../support/ai-interpret-layout.ts";
import { runCase, type Theme, visible } from "../support/business-events-gui.ts";
import { accessibleDescription, interpretRequests } from "../support/interpret-blocked-gui.ts";
import {
  expectBlockedReason,
  expectFa46Inputs,
  expectRuleBreak,
  expectSalesWithRightOfReturn,
  expectWholeHint,
  fieldReason,
  fillFa46,
  firstTable,
  opener,
  sampleButton,
  swrTexts,
} from "../support/sales-with-right-of-return-gui.ts";
import {
  claimSentences,
  methodSentence,
  totalSentence,
} from "../support/sales-with-right-of-return-gui-cells.ts";
import { interpretStatements, tabTo } from "../support/textbook-walkthrough-keys.ts";
import {
  interpretPanel,
  money,
  teachingOn,
  type WriteGuard,
} from "../support/textbook-walkthrough.ts";
import { walkthroughSuite } from "../support/textbook-walkthrough-suite.ts";

const suite = walkthroughSuite("textbook-sample-fa46");
/** The sample list, opened from the FA-2 company. */
const companies = () => `${suite.address}/#/companies?company=${suite.hosts["FA-2"]}`;
const sample = fa46SalesWithRightOfReturn;
const { b, f } = fa46Contrasts;
const CHAPTER = "收入";
const ROUTE = "#/sales-with-right-of-return";
const OPENER = ".swr-head .ai-interpret-open";

/** The FA-46 row, in FA's 收入 group, comes right after FA-45; its link opens the page. */
async function openFromCatalogue(page: Page, language: Language) {
  const company = language === "zh" ? companyZh : companyEn;
  const openLabel = (id: string) => `${company["co.open"]} ${id}`;
  await page.goto(companies());
  const title = page.locator("th.textbook-chapter-title", { hasText: new RegExp(`^${CHAPTER}$`) });
  const chapter = page.locator("tbody.textbook-chapter").filter({ has: title });
  const link = chapter.getByRole("link", { name: openLabel("FA-46"), exact: true });
  await visible(link);
  await visible(chapter.getByRole("link", { name: openLabel("FA-45"), exact: true }));
  const opens = (
    await page
      .getByRole("link")
      .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("aria-label") ?? ""))
  ).filter((text) => text.startsWith(`${company["co.open"]} `));
  const [fa45, fa46] = ["FA-45", "FA-46"].map((id) => opens.indexOf(openLabel(id)));
  assert.ok(fa45 !== -1 && fa46 === (fa45 ?? -1) + 1, `FA-46 comes right after FA-45: ${opens}`);
  const section = chapter.locator(
    "xpath=preceding-sibling::tbody[contains(@class,'textbook-section')][1]",
  );
  const heading = (await section.textContent()) ?? "";
  assert.ok(heading.includes(company["tb.sectionFa"]), `FA-46 is listed under ${heading}`);
  await link.click();
  // The page cleans `sample` from the address after loading it: wait for that, never read it once.
  await page.waitForURL((url) => url.hash.startsWith(ROUTE) && !url.href.includes("sample="));
  await visible(firstTable(page, language));
  assert.ok(!page.url().includes("sample="), "FA-46: the address keeps no sample");
  await expectFa46Inputs(page, sample.inputs, "FA-46 opened");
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

type Interpreted = { id: string; contrast: SalesWithRightOfReturnContrast; quotes: string[] };

/** ✦ by Enter: the answer quotes `quotes`, the method, claims and total; table 1 in view. */
async function interpretCase(
  page: Page,
  language: Language,
  writes: WriteGuard,
  { id, contrast, quotes }: Interpreted,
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
    methodSentence(language, contrast),
    ...claimSentences(language, contrast),
    totalSentence(language, contrast),
  ];
  const name = swrTexts[language]["swr.explain"];
  await interpretStatements(page, writes, id, said, name, whileOpen, language);
}

/** Reloads the sample by its button and checks it is back. */
async function reloadSample(page: Page, language: Language, at: string) {
  await sampleButton(page, language).click();
  await expectSalesWithRightOfReturn(page, language, sample, at);
}

/** Step 4: k 900 (b) with ✦'s answer, then the sample with r1 25 (f). */
async function changeClaims(page: Page, language: Language, writes: WriteGuard) {
  await fillFa46(page, { unitsReturned: "900" });
  await expectSalesWithRightOfReturn(page, language, b, `FA-46 ${language} b`);
  await expectNoOverflow(page, `FA-46 ${language} b`);
  const more = ["450000.00", "2050000.00"];
  await interpretCase(page, language, writes, { id: "FA-46 b", contrast: b, quotes: more });
  await reloadSample(page, language, `FA-46 ${language} sample before f`);
  await fillFa46(page, { revisedReturnRate: "25" });
  await expectSalesWithRightOfReturn(page, language, f, `FA-46 ${language} f`);
  await expectNoOverflow(page, `FA-46 ${language} f`);
  const higher = ["625000.00", "325000.00"];
  await interpretCase(page, language, writes, { id: "FA-46 f", contrast: f, quotes: higher });
}

/** Steps 5–6: k 5,001 (x1) out of scope, then r1 cleared (missing), then n 5000.5 (n3). */
async function expectRefusals(page: Page, language: Language) {
  await reloadSample(page, language, `FA-46 ${language} sample before x1`);
  await fillFa46(page, { unitsReturned: "5001" });
  await expectRuleBreak(page, language, "returned_exceeds_sold", `FA-46 ${language} x1`);
  const outOfScope = swrTexts[language]["swr.outOfScope"];
  await expectBlocked(page, language, outOfScope, `FA-46 ${language} x1`);
  await fillFa46(page, { unitsReturned: "600", revisedReturnRate: "" });
  const missing = fieldReason(language, "missing", "revisedReturnRate");
  await expectBlocked(page, language, missing, `FA-46 ${language} r1 cleared`);
  await fillFa46(page, { revisedReturnRate: "15", quantitySold: "5000.5" });
  const at = `FA-46 ${language} n3`;
  await expectBlocked(page, language, fieldReason(language, "fix", "quantitySold"), at);
  await expectWholeHint(page, language, "quantitySold", at);
}

function sampleCase(language: Language, theme: Theme) {
  const name = `textbook-sample-fa46-${language}`;
  test(`FA-46 from the sample list to ✦, changed claims and the refusals (${language}, ${theme})`, async () => {
    await runCase(suite.options(name, language, theme), async (page) => {
      const writes = suite.guard();
      await teachingOn(page, language, theme);
      await openFromCatalogue(page, language);
      await expectNoOverflow(page, `FA-46 ${language} opened`);
      await expectSalesWithRightOfReturn(page, language, sample, `FA-46 ${language}`);
      const quotes = ["500000.00", "2000000.00", "125000.00", "75000.00", "2200000.00"];
      await interpretCase(page, language, writes, { id: "FA-46", contrast: sample, quotes });
      await changeClaims(page, language, writes);
      await writes.unchanged(`FA-46 ${language} refusals`, () => expectRefusals(page, language));
    });
  }, 120_000);
}

sampleCase("zh", "red");
sampleCase("en", "green");
