// FAMA-95 (D1353) acceptance #9: the MA-44 teaching sample end to end in real Chrome over a
// demo-AI server, once in Chinese (red) and once in English (green). "Open MA-44" in the companies
// list, the row after MA-43 in MA's 营运资本管理 group, lands on the gradual supply page with all
// eight inputs filled and no `sample` left in the address; the make / buy table matches the sample
// (buying's delivery days "—") with the make and yes claims and the rounding footnote. ✦ opens by
// Enter and its answer quotes 3,000.00, 60.00, 1,440.00, 12,240.00, 300.00, 240.00 and 14,640.00
// with the method and claim sentences verbatim; Esc returns focus to ✦. Km → 5400 (b) makes buying
// cheaper and ✦ quotes 9,000.00 and 15,120.00. From the sample, daily output → 10 (x1) leaves only
// the rule's text and blocks ✦ as out of scope: it stays in the Tab order with aria-disabled, its
// title and accessible description the same, and neither Enter nor a click asks the AI; daily
// output back, clearing the annual demand names it as missing and, mended, "3600.5" (n3) names it
// as to fix. Nothing is written (D859).
import assert from "node:assert/strict";
import { test } from "vitest";
import type { Locator, Page } from "playwright";
import { ma44Contrasts, ma44GradualSupply } from "@erp/core/textbook";
import { companyEn, companyZh } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectInView, expectNoOverflow } from "../support/ai-interpret-layout.ts";
import { runCase, type Theme, visible } from "../support/business-events-gui.ts";
import {
  answerSentences,
  expectBlockedReason,
  expectMa44Inputs,
  expectResult,
  expectRuleBreak,
  fieldReason,
  fillMa44,
  gsTexts,
  type Ma44Case,
  opener,
  resultTable,
  sampleButton,
  shown,
} from "../support/gradual-supply-gui.ts";
import { accessibleDescription, interpretRequests } from "../support/interpret-blocked-gui.ts";
import { interpretStatements, tabTo } from "../support/textbook-walkthrough-keys.ts";
import { interpretPanel, teachingOn, type WriteGuard } from "../support/textbook-walkthrough.ts";
import { walkthroughSuite } from "../support/textbook-walkthrough-suite.ts";

const suite = walkthroughSuite("textbook-sample-ma44");
/** The sample list, opened from the MA-4 company. */
const companies = () => `${suite.address}/#/companies?company=${suite.hosts["MA-4"]}`;
const sample = ma44GradualSupply;
const { highSetup } = ma44Contrasts;
const CHAPTER = "营运资本管理";
const ROUTE = "#/management/gradual-supply";
const OPENER = ".gs-head .ai-interpret-open";

/** MA-44 follows MA-43 in MA's 营运资本管理 group; its link opens the filled page. */
async function openFromCatalogue(page: Page, language: Language) {
  const company = language === "zh" ? companyZh : companyEn;
  await page.goto(companies());
  const title = page.locator("th.textbook-chapter-title", { hasText: new RegExp(`^${CHAPTER}$`) });
  const chapter = page.locator("tbody.textbook-chapter").filter({ has: title });
  const open = `${company["co.open"]} MA-44`;
  const link = chapter.getByRole("link", { name: open, exact: true });
  await visible(link);
  const links = await chapter
    .getByRole("link")
    .evaluateAll((all) => all.map((a) => a.getAttribute("aria-label")));
  const at = links.indexOf(open);
  assert.equal(links[at - 1], `${company["co.open"]} MA-43`, `MA-44 follows MA-43: ${links}`);
  const section = chapter.locator(
    "xpath=preceding-sibling::tbody[contains(@class,'textbook-section')][1]",
  );
  const heading = (await section.textContent()) ?? "";
  assert.ok(heading.includes(company["tb.sectionMa"]), `MA-44 is listed under ${heading}`);
  await link.click();
  await page.waitForURL((url) => url.hash.startsWith(ROUTE) && !url.href.includes("sample="));
  await visible(resultTable(page, language));
  assert.ok(!page.url().includes("sample="), "MA-44: the address keeps no sample");
  await expectMa44Inputs(page, sample.inputs, "MA-44 opened");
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

/** ✦ by Enter: the answer quotes `figures` and the method and claim sentences of `contrast`. */
async function interpretGradualSupply(
  page: Page,
  writes: WriteGuard,
  { language, at }: { language: Language; at: string },
  contrast: Ma44Case,
  figures: readonly string[],
) {
  const star = opener(page, language);
  await visible(star);
  assert.notEqual(await star.getAttribute("aria-disabled"), "true", `${at}: ✦ enabled`);
  const quotes = [...figures, ...answerSentences(language, contrast)];
  const whileOpen = async (panel: Locator) => {
    await expectInView(resultTable(page, language), panel, at);
    await expectNoOverflow(page, at);
  };
  const explain = gsTexts[language]["gs.explain"];
  await interpretStatements(page, writes, "MA-44", quotes, explain, whileOpen, language);
}

/** The sample's quotes: each option's lot and costs, and making's delivery days. */
const { make, buy } = sample.expected;
const sampleFigures = [
  make.lot,
  make.deliveryDays,
  make.inventoryCost,
  make.totalCost,
  buy.lot,
  buy.inventoryCost,
  buy.totalCost,
].map(shown);

/** Step 4: Km → 5400 (b) makes buying cheaper; ✦ quotes 9,000.00 and 15,120.00. */
async function expectClaimsChange(page: Page, writes: WriteGuard, language: Language) {
  await fillMa44(page, { setupCost: "5400" });
  const at = `MA-44 ${language} b`;
  await expectResult(page, language, highSetup, at);
  await expectNoOverflow(page, at);
  const b = highSetup.expected.make;
  const figures = [shown(b.lot), shown(b.totalCost)];
  await interpretGradualSupply(page, writes, { language, at }, highSetup, figures);
}

/** Steps 5–6: daily output at 10 (x1) is out of scope; then demand cleared, then n3. */
async function expectRefusals(page: Page, language: Language) {
  await sampleButton(page, language).click();
  await fillMa44(page, { dailyOutput: "10" });
  await expectRuleBreak(page, language, "output_not_above_usage", `MA-44 ${language} x1`);
  const outOfScope = gsTexts[language]["gs.outOfScope"];
  await expectBlocked(page, language, outOfScope, `MA-44 ${language} x1`);
  await fillMa44(page, { dailyOutput: sample.inputs.dailyOutput, annualDemand: "" });
  const missing = fieldReason(language, "missing", "annualDemand");
  await expectBlocked(page, language, missing, `MA-44 ${language} demand cleared`);
  await fillMa44(page, { annualDemand: "3600.5" });
  const fix = fieldReason(language, "fix", "annualDemand");
  await expectBlocked(page, language, fix, `MA-44 ${language} n3`);
}

function sampleCase(language: Language, theme: Theme) {
  const name = `textbook-sample-ma44-${language}`;
  test(`MA-44 from the sample list to ✦, changed claims and the refusals (${language}, ${theme})`, async () => {
    await runCase(suite.options(name, language, theme), async (page) => {
      const writes = suite.guard();
      await teachingOn(page, language, theme);
      await openFromCatalogue(page, language);
      await expectNoOverflow(page, `MA-44 ${language} opened`);
      await expectResult(page, language, sample, `MA-44 ${language}`);
      const at = `MA-44 ${language} with ✦`;
      await interpretGradualSupply(page, writes, { language, at }, sample, sampleFigures);
      await expectClaimsChange(page, writes, language);
      await writes.unchanged(`MA-44 ${language} edits`, () => expectRefusals(page, language));
    });
  }, 120_000);
}

sampleCase("zh", "red");
sampleCase("en", "green");
