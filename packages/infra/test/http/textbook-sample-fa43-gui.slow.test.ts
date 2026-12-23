// FAMA-88 (D1336) acceptance #9: the FA-43 teaching sample end to end in real Chrome over a
// demo-AI server, once in Chinese (red) and once in English (green). "Open FA-43" in the companies
// list, in FA's group 租赁 right after FA-38, lands on the sale-and-leaseback page with "is a sale"
// chosen, all six values filled and no `sample` left in the address; the three tables match the
// sample's (lease value 3,706,432.77, leaseback at market terms 3,306,432.77, right-of-use asset
// 1,983,859.66, gain recognised 677,426.89, entry 7,383,859.66 both sides) and the claims are
// aboveFair and mostDeferred. ✦ opens by Enter and its answer quotes 7.7217, 3,706,432.77,
// 1,983,859.66, 3,306,432.77, 677,426.89, 400,000.00, 2,000,000.00, 1,322,573.11 and both claims
// verbatim; Esc returns focus to ✦. P 4,600,000 (c) adds the prepaid rent and ✦ then quotes
// 4,106,432.77, 2,463,859.66, 357,426.89, 1,642,573.11; not a sale (i) keeps the asset and ✦
// quotes no right-of-use asset. R 750,000 (r3) leaves only the leaseback_whole_asset text and
// blocks ✦ as out of scope: it stays in the Tab order with aria-disabled, its title and accessible
// description the same, and neither Enter nor a click asks the AI; clearing R then names it as
// missing. Every step checks the first table in view under ✦ and no overflow. Nothing is written.
import assert from "node:assert/strict";
import { test } from "vitest";
import type { Locator, Page } from "playwright";
import { type SaleLeasebackContrast, fa43Contrasts, fa43SaleLeaseback } from "@erp/core/textbook";
import { companyEn, companyZh } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectInView, expectNoOverflow } from "../support/ai-interpret-layout.ts";
import {
  expectBlockedReason,
  expectFa43Inputs,
  expectRuleBreak,
  expectSaleLeaseback,
  fieldReason,
  fillFa43,
  firstTable,
  opener,
  slbTexts,
} from "../support/sale-leaseback-gui.ts";
import { claimSentences } from "../support/sale-leaseback-gui-cells.ts";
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

const suite = walkthroughSuite("textbook-sample-fa43");
/** The sample list, opened from the FA-2 company. */
const companies = () => `${suite.address}/#/companies?company=${suite.hosts["FA-2"]}`;
const sample = fa43SaleLeaseback;
const { belowFair, notSale } = fa43Contrasts;
const CHAPTER = "租赁";
const ROUTE = "#/sale-leaseback";
const OPENER = ".slb-head .ai-interpret-open";

/** The FA-43 row, in FA's 租赁 group, comes right after FA-38; its link opens the page. */
async function openFromCatalogue(page: Page, language: Language) {
  const company = language === "zh" ? companyZh : companyEn;
  await page.goto(companies());
  const title = page.locator("th.textbook-chapter-title", { hasText: new RegExp(`^${CHAPTER}$`) });
  const chapter = page.locator("tbody.textbook-chapter").filter({ has: title });
  const link = chapter.getByRole("link", { name: `${company["co.open"]} FA-43`, exact: true });
  await visible(link);
  await visible(chapter.getByRole("link", { name: `${company["co.open"]} FA-38`, exact: true }));
  const opens = (
    await page
      .getByRole("link")
      .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("aria-label") ?? ""))
  ).filter((text) => text.startsWith(`${company["co.open"]} `));
  const [fa38, fa43] = ["FA-38", "FA-43"].map((id) => opens.indexOf(`${company["co.open"]} ${id}`));
  assert.ok(fa38 !== -1 && fa43 === (fa38 ?? -1) + 1, `FA-43 comes right after FA-38: ${opens}`);
  const section = chapter.locator(
    "xpath=preceding-sibling::tbody[contains(@class,'textbook-section')][1]",
  );
  const heading = (await section.textContent()) ?? "";
  assert.ok(heading.includes(company["tb.sectionFa"]), `FA-43 is listed under ${heading}`);
  await link.click();
  // The page cleans `sample` from the address after loading it: wait for that, never read it once.
  await page.waitForURL((url) => url.hash.startsWith(ROUTE) && !url.href.includes("sample="));
  await visible(firstTable(page, language, sample));
  assert.ok(!page.url().includes("sample="), "FA-43: the address keeps no sample");
  await expectFa43Inputs(page, language, sample.inputs, "FA-43 opened");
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
  contrast: SaleLeasebackContrast;
  /** Figures quoted as they are (the annuity factor) or by `money()`. */
  quotes: string[];
  /** Words the answer must not contain. */
  absent?: string;
};

/** ✦ by Enter: the answer quotes `quotes` and the case's claims; the first table in view. */
async function interpretCase(
  page: Page,
  language: Language,
  writes: WriteGuard,
  { id, contrast, quotes, absent }: Interpreted,
) {
  const star = opener(page, language);
  await visible(star);
  assert.notEqual(await star.getAttribute("aria-disabled"), "true", `${id}: ✦ enabled`);
  const at = `${id} ${language} with ✦`;
  const whileOpen = async (panel: Locator) => {
    await expectInView(firstTable(page, language, contrast), panel, at);
    await expectNoOverflow(page, at);
    if (absent)
      assert.ok(!((await panel.textContent()) ?? "").includes(absent), `${at}: no “${absent}”`);
  };
  const said = [...quotes, ...claimSentences(language, contrast)];
  const name = slbTexts[language]["slb.explain"];
  await interpretStatements(page, writes, id, said, name, whileOpen, language);
}

const words = {
  zh: { prepaid: "作为预付租金", notSale: "不属于销售", rightOfUse: "使用权资产 1," },
  en: { prepaid: "prepaid rent", notSale: "not a sale", rightOfUse: "right-of-use asset 1," },
} as const;

/** Step 4: P 4,600,000 (c) with ✦'s answer, then P back and not a sale (i) with ✦'s answer. */
async function changeClaims(page: Page, language: Language, writes: WriteGuard) {
  await fillFa43(page, language, { price: "4600000" });
  await expectSaleLeaseback(page, language, belowFair, `FA-43 ${language} c`);
  await expectNoOverflow(page, `FA-43 ${language} c`);
  const below = ["4106432.77", "2463859.66", "357426.89", "1642573.11"].map(money);
  const quotes = [...below, words[language].prepaid];
  await interpretCase(page, language, writes, { id: "FA-43 c", contrast: belowFair, quotes });
  await fillFa43(page, language, { price: "5400000", transfer: "notSale" });
  await expectSaleLeaseback(page, language, notSale, `FA-43 ${language} i`);
  await expectNoOverflow(page, `FA-43 ${language} i`);
  const { notSale: says, rightOfUse: absent } = words[language];
  await interpretCase(page, language, writes, {
    id: "FA-43 i",
    contrast: notSale,
    quotes: [says],
    absent,
  });
}

/** Step 5: a sale again with R 750,000 (r3) breaks leaseback_whole_asset, then R cleared. */
async function expectRefusals(page: Page, language: Language) {
  await fillFa43(page, language, { transfer: "sale", annualRent: "750000" });
  await expectRuleBreak(page, language, "leaseback_whole_asset", `FA-43 ${language} r3`);
  const outOfScope = slbTexts[language]["slb.outOfScope"];
  await expectBlocked(page, language, outOfScope, `FA-43 ${language} r3`);
  await fillFa43(page, language, { annualRent: "" });
  const missing = fieldReason(language, "missing", "annualRent");
  await expectBlocked(page, language, missing, `FA-43 ${language} R cleared`);
}

function sampleCase(language: Language, theme: Theme) {
  const name = `textbook-sample-fa43-${language}`;
  test(`FA-43 from the sample list to ✦, changed claims and the refusals (${language}, ${theme})`, async () => {
    await runCase(suite.options(name, language, theme), async (page) => {
      const writes = suite.guard();
      await teachingOn(page, language, theme);
      await openFromCatalogue(page, language);
      await expectNoOverflow(page, `FA-43 ${language} opened`);
      await expectSaleLeaseback(page, language, sample, `FA-43 ${language}`);
      const e = sample.expected;
      const amounts = [e.presentValue, e.rightOfUseAsset, e.marketValue, e.recognisedGain];
      amounts.push(e.offMarketAmount, e.totalGain, e.retainedGain);
      const quotes = [e.annuityFactor, ...amounts.map(money)];
      await interpretCase(page, language, writes, { id: "FA-43", contrast: sample, quotes });
      await changeClaims(page, language, writes);
      await writes.unchanged(`FA-43 ${language} refusals`, () => expectRefusals(page, language));
    });
  }, 120_000);
}

sampleCase("zh", "red");
sampleCase("en", "green");
