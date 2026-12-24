// FAMA-93 (D1348) acceptance #9: the MA-43 teaching sample end to end in real Chrome over a
// demo-AI server, once in Chinese (red) and once in English (green). "Open MA-43" in the companies
// list, the row after MA-42 in MA's 营运资本管理 group, lands on the safety stock page with all
// thirteen inputs filled and no `sample` left in the address; the options and lowest-cost tables
// match the sample (the 10.00 row marked lowest; 100.00, 110.00, 0.50, 24.00, 30.00, 54.00) with
// the positive and remaining claims, the rounding footnote and no tie footnote. ✦ opens by Enter
// and its answer quotes 100.00, 110.00, 24.00, 30.00, 54.00, 10.00 and 0.50 with the method and
// claim sentences verbatim; Esc returns focus to ✦. Ku → 40 (b) leaves no stockout and ✦ quotes
// 120.00 and 60.00; Ku → 1 (t) ties, takes no safety stock and shows the tie footnote, which the
// answer does not repeat. From the sample, probability 5 → 4.99 (x1) leaves only the rule's text
// and blocks ✦ as out of scope: it stays in the Tab order with aria-disabled, its title and
// accessible description the same, and neither Enter nor a click asks the AI; probability 5 back,
// clearing the orders names them as missing and, mended, demand 1 "80.5" (n3) names it as to fix.
// Nothing is written (D859).
import assert from "node:assert/strict";
import { test } from "vitest";
import type { Locator, Page } from "playwright";
import { ma43Contrasts, ma43SafetyStock } from "@erp/core/textbook";
import { companyEn, companyZh } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectInView, expectNoOverflow } from "../support/ai-interpret-layout.ts";
import { runCase, type Theme, visible } from "../support/business-events-gui.ts";
import { accessibleDescription, interpretRequests } from "../support/interpret-blocked-gui.ts";
import {
  answerSentences,
  expectBlockedReason,
  expectMa43Inputs,
  expectResult,
  expectRuleBreak,
  fieldReason,
  fillMa43,
  type Ma43Case,
  opener,
  resultTable,
  sampleButton,
  shown,
  ssTexts,
} from "../support/safety-stock-gui.ts";
import { interpretStatements, tabTo } from "../support/textbook-walkthrough-keys.ts";
import { interpretPanel, teachingOn, type WriteGuard } from "../support/textbook-walkthrough.ts";
import { walkthroughSuite } from "../support/textbook-walkthrough-suite.ts";

const suite = walkthroughSuite("textbook-sample-ma43");
/** The sample list, opened from the MA-4 company. */
const companies = () => `${suite.address}/#/companies?company=${suite.hosts["MA-4"]}`;
const sample = ma43SafetyStock;
const { costlyStockout, tie } = ma43Contrasts;
const CHAPTER = "营运资本管理";
const ROUTE = "#/management/safety-stock";
const OPENER = ".ss-head .ai-interpret-open";

/** MA-43 follows MA-42 in MA's 营运资本管理 group; its link opens the filled page. */
async function openFromCatalogue(page: Page, language: Language) {
  const company = language === "zh" ? companyZh : companyEn;
  await page.goto(companies());
  const title = page.locator("th.textbook-chapter-title", { hasText: new RegExp(`^${CHAPTER}$`) });
  const chapter = page.locator("tbody.textbook-chapter").filter({ has: title });
  const open = `${company["co.open"]} MA-43`;
  const link = chapter.getByRole("link", { name: open, exact: true });
  await visible(link);
  const links = await chapter
    .getByRole("link")
    .evaluateAll((all) => all.map((a) => a.getAttribute("aria-label")));
  const at = links.indexOf(open);
  assert.equal(links[at - 1], `${company["co.open"]} MA-42`, `MA-43 follows MA-42: ${links}`);
  const section = chapter.locator(
    "xpath=preceding-sibling::tbody[contains(@class,'textbook-section')][1]",
  );
  const heading = (await section.textContent()) ?? "";
  assert.ok(heading.includes(company["tb.sectionMa"]), `MA-43 is listed under ${heading}`);
  await link.click();
  await page.waitForURL((url) => url.hash.startsWith(ROUTE) && !url.href.includes("sample="));
  await visible(resultTable(page, language, "ss.lowestTable"));
  assert.ok(!page.url().includes("sample="), "MA-43: the address keeps no sample");
  await expectMa43Inputs(page, sample.inputs, "MA-43 opened");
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

/** ✦ by Enter: the answer quotes `figures` and the sentences of `contrast`, never the tie note. */
async function interpretSafetyStock(
  page: Page,
  writes: WriteGuard,
  { language, at }: { language: Language; at: string },
  contrast: Ma43Case,
  figures: readonly string[],
) {
  const star = opener(page, language);
  await visible(star);
  assert.notEqual(await star.getAttribute("aria-disabled"), "true", `${at}: ✦ enabled`);
  const t = ssTexts[language];
  const quotes = [...figures, ...answerSentences(language, contrast)];
  const whileOpen = async (panel: Locator) => {
    await expectInView(resultTable(page, language, "ss.lowestTable"), panel, at);
    await expectNoOverflow(page, at);
    const answer = (await panel.textContent()) ?? "";
    assert.ok(!answer.includes(t["ss.tie"]), `${at}: the answer repeats the tie footnote`);
  };
  await interpretStatements(page, writes, "MA-43", quotes, t["ss.explain"], whileOpen, language);
}

/** The sample's quotes: the mean, the reorder point, the three costs, the safety stock, shortage. */
const { lowest, meanDemand } = sample.expected;
const sampleFigures = [
  meanDemand,
  lowest.reorderPoint,
  lowest.stockoutCost,
  lowest.carryingCost,
  lowest.totalCost,
  lowest.safetyStock,
  lowest.expectedShortage,
].map(shown);

/** Step 4: Ku → 40 (b) quotes 120.00 and 60.00; Ku → 1 (t) ties at no safety stock. */
async function expectClaimsChange(page: Page, writes: WriteGuard, language: Language) {
  const b = costlyStockout.expected.lowest;
  const changes = [
    ["40", costlyStockout, "b", [shown(b.reorderPoint), shown(b.totalCost)]],
    ["1", tie, "t", []],
  ] as const;
  for (const [stockoutCostPerUnit, contrast, name, figures] of changes) {
    await fillMa43(page, { stockoutCostPerUnit });
    const at = `MA-43 ${language} ${name}`;
    await expectResult(page, language, contrast, at);
    await expectNoOverflow(page, at);
    await interpretSafetyStock(page, writes, { language, at }, contrast, figures);
  }
}

/** Steps 5–6: probability 5 at 4.99 (x1) is out of scope; then orders cleared, then n3. */
async function expectRefusals(page: Page, language: Language) {
  await sampleButton(page, language).click();
  await fillMa43(page, { probability5: "4.99" });
  await expectRuleBreak(page, language, "probability_sum", `MA-43 ${language} x1`);
  const outOfScope = ssTexts[language]["ss.outOfScope"];
  await expectBlocked(page, language, outOfScope, `MA-43 ${language} x1`);
  await fillMa43(page, { probability5: sample.inputs.probability5, ordersPerYear: "" });
  const missing = fieldReason(language, "missing", "ordersPerYear");
  await expectBlocked(page, language, missing, `MA-43 ${language} orders cleared`);
  await fillMa43(page, { ordersPerYear: sample.inputs.ordersPerYear, demand1: "80.5" });
  const fix = fieldReason(language, "fix", "demand1");
  await expectBlocked(page, language, fix, `MA-43 ${language} n3`);
}

function sampleCase(language: Language, theme: Theme) {
  const name = `textbook-sample-ma43-${language}`;
  test(`MA-43 from the sample list to ✦, changed claims and the refusals (${language}, ${theme})`, async () => {
    await runCase(suite.options(name, language, theme), async (page) => {
      const writes = suite.guard();
      await teachingOn(page, language, theme);
      await openFromCatalogue(page, language);
      await expectNoOverflow(page, `MA-43 ${language} opened`);
      await expectResult(page, language, sample, `MA-43 ${language}`);
      const at = `MA-43 ${language} with ✦`;
      await interpretSafetyStock(page, writes, { language, at }, sample, sampleFigures);
      await expectClaimsChange(page, writes, language);
      await writes.unchanged(`MA-43 ${language} edits`, () => expectRefusals(page, language));
    });
  }, 120_000);
}

sampleCase("zh", "red");
sampleCase("en", "green");
