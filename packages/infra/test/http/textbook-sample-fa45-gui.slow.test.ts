// FAMA-92 (D1347) acceptance #9: the FA-45 teaching sample end to end in real Chrome over a
// demo-AI server, once in Chinese (red) and once in English (green). "Open FA-45" in the companies
// list, in FA's group 收入 right after FA-44, lands on the customer-loyalty-points page with all
// eight inputs filled and no `sample` left in the address; the allocation table (91,324.20 /
// 8,675.80, ratios 91.32 / 8.68, total 109,500.00 / 100.00 / 100,000.00) and the six revenue rows
// (prior revenue 0.00, contract liability 4,566.21) match the sample's, the claims are discounted
// and partial and the rounding footnote shows. ✦ opens by Enter and its answer quotes 9,500.00,
// 91,324.20, 8,675.80, 4,109.59, 4,566.21, the method sentence and both claims verbatim; Esc
// returns focus to ✦. P 120,000 (f) says premium and ✦ quotes 10,410.96 and 5,479.45; the sample
// again with R 9,500 (b) says complete and ✦ quotes 8,675.80. The sample again with E 10,001 (x1)
// leaves only the expected_exceeds_granted text and blocks ✦ as out of scope: it stays in the Tab
// order with aria-disabled, its title and accessible description the same, and neither Enter nor
// a click asks the AI; E back to 9,500 and Q cleared names Q as missing; Q back and N 10000.5 (n3)
// names N to fix, with the whole-number hint under it. Every step checks the allocation table in
// view under ✦ and no overflow. Nothing is written.
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright";
import { test } from "vitest";
import {
  type CustomerLoyaltyPointsContrast,
  fa45Contrasts,
  fa45CustomerLoyaltyPoints,
} from "@erp/core/textbook";
import { companyEn, companyZh } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectInView, expectNoOverflow } from "../support/ai-interpret-layout.ts";
import { runCase, type Theme, visible } from "../support/business-events-gui.ts";
import {
  clpTexts,
  expectBlockedReason,
  expectCustomerLoyaltyPoints,
  expectFa45Inputs,
  expectRuleBreak,
  expectWholeHint,
  fieldReason,
  fillFa45,
  firstTable,
  opener,
  sampleButton,
} from "../support/customer-loyalty-points-gui.ts";
import { claimSentences, methodSentence } from "../support/customer-loyalty-points-gui-cells.ts";
import { accessibleDescription, interpretRequests } from "../support/interpret-blocked-gui.ts";
import { interpretStatements, tabTo } from "../support/textbook-walkthrough-keys.ts";
import {
  interpretPanel,
  money,
  teachingOn,
  type WriteGuard,
} from "../support/textbook-walkthrough.ts";
import { walkthroughSuite } from "../support/textbook-walkthrough-suite.ts";

const suite = walkthroughSuite("textbook-sample-fa45");
/** The sample list, opened from the FA-2 company. */
const companies = () => `${suite.address}/#/companies?company=${suite.hosts["FA-2"]}`;
const sample = fa45CustomerLoyaltyPoints;
const { b, f } = fa45Contrasts;
const CHAPTER = "收入";
const ROUTE = "#/customer-loyalty-points";
const OPENER = ".clp-head .ai-interpret-open";

/** The FA-45 row, in FA's 收入 group, comes right after FA-44; its link opens the page. */
async function openFromCatalogue(page: Page, language: Language) {
  const company = language === "zh" ? companyZh : companyEn;
  const openLabel = (id: string) => `${company["co.open"]} ${id}`;
  await page.goto(companies());
  const title = page.locator("th.textbook-chapter-title", { hasText: new RegExp(`^${CHAPTER}$`) });
  const chapter = page.locator("tbody.textbook-chapter").filter({ has: title });
  const link = chapter.getByRole("link", { name: openLabel("FA-45"), exact: true });
  await visible(link);
  await visible(chapter.getByRole("link", { name: openLabel("FA-44"), exact: true }));
  const opens = (
    await page
      .getByRole("link")
      .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("aria-label") ?? ""))
  ).filter((text) => text.startsWith(`${company["co.open"]} `));
  const [fa44, fa45] = ["FA-44", "FA-45"].map((id) => opens.indexOf(openLabel(id)));
  assert.ok(fa44 !== -1 && fa45 === (fa44 ?? -1) + 1, `FA-45 comes right after FA-44: ${opens}`);
  const section = chapter.locator(
    "xpath=preceding-sibling::tbody[contains(@class,'textbook-section')][1]",
  );
  const heading = (await section.textContent()) ?? "";
  assert.ok(heading.includes(company["tb.sectionFa"]), `FA-45 is listed under ${heading}`);
  await link.click();
  // The page cleans `sample` from the address after loading it: wait for that, never read it once.
  await page.waitForURL((url) => url.hash.startsWith(ROUTE) && !url.href.includes("sample="));
  await visible(firstTable(page, language));
  assert.ok(!page.url().includes("sample="), "FA-45: the address keeps no sample");
  await expectFa45Inputs(page, sample.inputs, "FA-45 opened");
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

type Interpreted = { id: string; contrast: CustomerLoyaltyPointsContrast; quotes: string[] };

/** ✦ by Enter: the answer quotes `quotes`, the method and the claims; the allocation in view. */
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
  ];
  const name = clpTexts[language]["clp.explain"];
  await interpretStatements(page, writes, id, said, name, whileOpen, language);
}

/** Reloads the sample by its button and checks it is back. */
async function reloadSample(page: Page, language: Language, at: string) {
  await sampleButton(page, language).click();
  await expectCustomerLoyaltyPoints(page, language, sample, at);
}

/** Step 4: P 120,000 (f) with ✦'s answer, then the sample with R 9,500 (b). */
async function changeClaims(page: Page, language: Language, writes: WriteGuard) {
  await fillFa45(page, { contractPrice: "120000" });
  await expectCustomerLoyaltyPoints(page, language, f, `FA-45 ${language} f`);
  await expectNoOverflow(page, `FA-45 ${language} f`);
  const premium = ["10410.96", "5479.45"];
  await interpretCase(page, language, writes, { id: "FA-45 f", contrast: f, quotes: premium });
  await reloadSample(page, language, `FA-45 ${language} sample before b`);
  await fillFa45(page, { pointsRedeemed: "9500" });
  await expectCustomerLoyaltyPoints(page, language, b, `FA-45 ${language} b`);
  await expectNoOverflow(page, `FA-45 ${language} b`);
  await interpretCase(page, language, writes, { id: "FA-45 b", contrast: b, quotes: ["8675.80"] });
}

/** Steps 5–6: E 10,001 (x1) out of scope, then Q cleared (missing), then N 10000.5 (n3). */
async function expectRefusals(page: Page, language: Language) {
  await reloadSample(page, language, `FA-45 ${language} sample before x1`);
  await fillFa45(page, { expectedTotalRedemption: "10001" });
  await expectRuleBreak(page, language, "expected_exceeds_granted", `FA-45 ${language} x1`);
  const outOfScope = clpTexts[language]["clp.outOfScope"];
  await expectBlocked(page, language, outOfScope, `FA-45 ${language} x1`);
  await fillFa45(page, { expectedTotalRedemption: "9500", priorPointsRevenue: "" });
  const missing = fieldReason(language, "missing", "priorPointsRevenue");
  await expectBlocked(page, language, missing, `FA-45 ${language} Q cleared`);
  await fillFa45(page, { priorPointsRevenue: "0.00", pointsGranted: "10000.5" });
  const at = `FA-45 ${language} n3`;
  await expectBlocked(page, language, fieldReason(language, "fix", "pointsGranted"), at);
  await expectWholeHint(page, language, "pointsGranted", at);
}

function sampleCase(language: Language, theme: Theme) {
  const name = `textbook-sample-fa45-${language}`;
  test(`FA-45 from the sample list to ✦, changed claims and the refusals (${language}, ${theme})`, async () => {
    await runCase(suite.options(name, language, theme), async (page) => {
      const writes = suite.guard();
      await teachingOn(page, language, theme);
      await openFromCatalogue(page, language);
      await expectNoOverflow(page, `FA-45 ${language} opened`);
      await expectCustomerLoyaltyPoints(page, language, sample, `FA-45 ${language}`);
      const quotes = ["9500", "91324.20", "8675.80", "4109.59", "4566.21"];
      await interpretCase(page, language, writes, { id: "FA-45", contrast: sample, quotes });
      await changeClaims(page, language, writes);
      await writes.unchanged(`FA-45 ${language} refusals`, () => expectRefusals(page, language));
    });
  }, 120_000);
}

sampleCase("zh", "red");
sampleCase("en", "green");
