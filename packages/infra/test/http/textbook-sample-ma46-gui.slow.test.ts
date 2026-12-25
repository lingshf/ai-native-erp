// FAMA-99 (D1365) acceptance #9: the MA-46 teaching sample end to end in real Chrome over a
// demo-AI server, once in Chinese (red) and once in English (green). "Open MA-46" in the companies
// list, in MA's group 资本结构 right after MA-27, lands on the capital structure page with all
// thirteen inputs filled and no `sample` left in the address; the after-tax EBIT is 3,750,000.00
// and the three tables match the sample with the plan2 and adds claims and the rounding
// footnote. ✦ opens by Enter and its answer quotes 34,722,222.22, 38,125,000.00, 37,045,454.55,
// 9.84%, 3,402,777.78 and 3,750,000.00 with the facts, method, claim and closing sentences
// verbatim; Esc returns focus to ✦. β3 → 1.5 (b) makes plan 3 best and ✦ quotes 38,750,000.00
// and 4,027,777.78; from the sample, β2 2 and β3 2.5 (a) make plan 1 best with no gain from debt
// and ✦ quotes 32,500,000.00. From the sample, Rm → 6 (x1) leaves only the rule's text and
// blocks ✦ as out of scope: it stays in the Tab order with aria-disabled, its title and
// accessible description the same, and neither Enter nor a click asks the AI; Rm back, clearing
// EBIT names it as missing and, mended, T "25%" (n3) names T as to fix. Nothing is written (D859).
import assert from "node:assert/strict";
import { test } from "vitest";
import type { Locator, Page } from "playwright";
import { ma46CapitalStructure, ma46Contrasts } from "@erp/core/textbook";
import { companyEn, companyZh } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectInView, expectNoOverflow } from "../support/ai-interpret-layout.ts";
import { runCase, type Theme, visible } from "../support/business-events-gui.ts";
import {
  answerSentences,
  csdTexts,
  expectBlockedReason,
  expectMa46Inputs,
  expectResult,
  expectRuleBreak,
  fieldReason,
  fillMa46,
  type Ma46Case,
  opener,
  planTable,
  sampleButton,
  shown,
} from "../support/capital-structure-gui.ts";
import { accessibleDescription, interpretRequests } from "../support/interpret-blocked-gui.ts";
import { interpretStatements, tabTo } from "../support/textbook-walkthrough-keys.ts";
import { interpretPanel, teachingOn, type WriteGuard } from "../support/textbook-walkthrough.ts";
import { walkthroughSuite } from "../support/textbook-walkthrough-suite.ts";

const suite = walkthroughSuite("textbook-sample-ma46");
/** The sample list, opened from the MA-4 company. */
const companies = () => `${suite.address}/#/companies?company=${suite.hosts["MA-4"]}`;
const sample = ma46CapitalStructure;
const { mostDebtBest, noDebtBest } = ma46Contrasts;
const CHAPTER = "资本结构";
const ROUTE = "#/management/capital-structure";
const OPENER = ".csd-head .ai-interpret-open";

/** MA-46 follows MA-27 in MA's 资本结构 group; its link opens the filled page. */
async function openFromCatalogue(page: Page, language: Language) {
  const company = language === "zh" ? companyZh : companyEn;
  await page.goto(companies());
  const title = page.locator("th.textbook-chapter-title", { hasText: new RegExp(`^${CHAPTER}$`) });
  const chapter = page.locator("tbody.textbook-chapter").filter({ has: title });
  const open = `${company["co.open"]} MA-46`;
  const link = chapter.getByRole("link", { name: open, exact: true });
  await visible(link);
  const links = await chapter
    .getByRole("link")
    .evaluateAll((all) => all.map((a) => a.getAttribute("aria-label")));
  const at = links.indexOf(open);
  assert.equal(links[at - 1], `${company["co.open"]} MA-27`, `MA-46 follows MA-27: ${links}`);
  const section = chapter.locator(
    "xpath=preceding-sibling::tbody[contains(@class,'textbook-section')][1]",
  );
  const heading = (await section.textContent()) ?? "";
  assert.ok(heading.includes(company["tb.sectionMa"]), `MA-46 is listed under ${heading}`);
  await link.click();
  await page.waitForURL((url) => url.hash.startsWith(ROUTE) && !url.href.includes("sample="));
  await visible(planTable(page, language, "plan1"));
  assert.ok(!page.url().includes("sample="), "MA-46: the address keeps no sample");
  await expectMa46Inputs(page, sample.inputs, "MA-46 opened");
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

/** ✦ by Enter: the answer quotes `figures` and the answer's sentences for `contrast`. */
async function interpretCapitalStructure(
  page: Page,
  writes: WriteGuard,
  { language, at }: { language: Language; at: string },
  contrast: Ma46Case,
  figures: readonly string[],
) {
  const star = opener(page, language);
  await visible(star);
  assert.notEqual(await star.getAttribute("aria-disabled"), "true", `${at}: ✦ enabled`);
  const quotes = [...figures, ...answerSentences(language, contrast)];
  const whileOpen = async (panel: Locator) => {
    await expectInView(planTable(page, language, "plan1"), panel, at);
    await expectNoOverflow(page, at);
  };
  const explain = csdTexts[language]["csd.explain"];
  await interpretStatements(page, writes, "MA-46", quotes, explain, whileOpen, language);
}

/** The sample's quotes: the three enterprise values, plan 2's cost, the gain and the EBIT. */
const { plan1, plan2, plan3, leverageGain, afterTaxEbit } = sample.expected;
const sampleFigures = [
  shown(plan1.enterpriseValue),
  shown(plan2.enterpriseValue),
  shown(plan3.enterpriseValue),
  `${shown(plan2.weightedAverageCost)}%`,
  shown(leverageGain),
  shown(afterTaxEbit),
];

/** Step 4: β3 → 1.5 (b) makes plan 3 best; then β2 2 and β3 2.5 (a), plan 1 and no gain. */
async function expectClaimsChange(page: Page, writes: WriteGuard, language: Language) {
  await fillMa46(page, { beta3: "1.5" });
  let at = `MA-46 ${language} b`;
  await expectResult(page, language, mostDebtBest, at);
  await expectNoOverflow(page, at);
  const b = mostDebtBest.expected;
  const bFigures = [shown(b.plan3.enterpriseValue), shown(b.leverageGain)];
  assert.deepEqual(bFigures, ["38,750,000.00", "4,027,777.78"], `${at}: the quoted figures`);
  await interpretCapitalStructure(page, writes, { language, at }, mostDebtBest, bFigures);
  await sampleButton(page, language).click();
  await fillMa46(page, { beta2: "2", beta3: "2.5" });
  at = `MA-46 ${language} a`;
  await expectResult(page, language, noDebtBest, at);
  await expectNoOverflow(page, at);
  const aFigures = [shown(noDebtBest.expected.plan2.enterpriseValue)];
  assert.deepEqual(aFigures, ["32,500,000.00"], `${at}: the quoted value`);
  await interpretCapitalStructure(page, writes, { language, at }, noDebtBest, aFigures);
}

/** Steps 5–6: Rm at 6 (x1) is out of scope; then EBIT cleared, then n3. */
async function expectRefusals(page: Page, language: Language) {
  await sampleButton(page, language).click();
  await fillMa46(page, { marketReturn: "6" });
  await expectRuleBreak(page, language, "market_not_above_risk_free", `MA-46 ${language} x1`);
  const outOfScope = csdTexts[language]["csd.outOfScope"];
  await expectBlocked(page, language, outOfScope, `MA-46 ${language} x1`);
  await fillMa46(page, { marketReturn: sample.inputs.marketReturn, ebit: "" });
  const missing = fieldReason(language, "missing", "ebit");
  await expectBlocked(page, language, missing, `MA-46 ${language} EBIT cleared`);
  await fillMa46(page, { ebit: sample.inputs.ebit, taxRate: "25%" });
  const fix = fieldReason(language, "fix", "taxRate");
  await expectBlocked(page, language, fix, `MA-46 ${language} n3`);
  const hint = page.locator("#csd-taxRate-issue");
  assert.equal(await hint.textContent(), csdTexts[language]["csd.issue.invalid"], "n3: the hint");
}

function sampleCase(language: Language, theme: Theme) {
  const name = `textbook-sample-ma46-${language}`;
  test(`MA-46 from the sample list to ✦, changed claims and the refusals (${language}, ${theme})`, async () => {
    await runCase(suite.options(name, language, theme), async (page) => {
      const writes = suite.guard();
      await teachingOn(page, language, theme);
      await openFromCatalogue(page, language);
      await expectNoOverflow(page, `MA-46 ${language} opened`);
      await expectResult(page, language, sample, `MA-46 ${language}`);
      const at = `MA-46 ${language} with ✦`;
      await interpretCapitalStructure(page, writes, { language, at }, sample, sampleFigures);
      await expectClaimsChange(page, writes, language);
      await writes.unchanged(`MA-46 ${language} edits`, () => expectRefusals(page, language));
    });
  }, 120_000);
}

sampleCase("zh", "red");
sampleCase("en", "green");
