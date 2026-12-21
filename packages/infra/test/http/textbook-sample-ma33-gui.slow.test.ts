// FAMA-76 (D1310) acceptance #9: the MA-33 teaching sample end to end in real Chrome over a
// demo-AI server, once in Chinese (red) and once in English (green). "Open MA-33" in the companies
// list, after MA-12 in MA's 短期经营决策 group, lands on the product pricing with all nine inputs
// filled and no `sample` left in the address; the two tables' nine rows match the sample and the
// claims say the cost is above the target cost and the full-cost-plus price above the target
// price. ✦ opens by Enter and its answer quotes 140.00, 131.25, 8.75, 182.00, 175.00, both claim
// sentences and the detail sentence verbatim; Esc returns focus to ✦. tm → 20 and m1 → 25 (c)
// turn both claims to "not above". Clearing TP blocks ✦ naming the target price: it stays in the
// Tab order with aria-disabled, its title and accessible description the same, and neither Enter
// nor a click asks the AI; TP → "175%" names it as to fix. Nothing is written (D859).
import assert from "node:assert/strict";
import { test } from "vitest";
import type { Locator, Page } from "playwright";
import { productPricingFieldText } from "@erp/core/contracts/product-pricing";
import { ma33Contrasts, ma33ProductPricing } from "@erp/core/textbook";
import { companyEn, companyZh } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectInView, expectNoOverflow } from "../support/ai-interpret-layout.ts";
import {
  claimSentences,
  costPlusTable,
  expectBlockedReason,
  expectMa33Inputs,
  expectPricing,
  field,
  fieldReason,
  fillMa33,
  opener,
  ppTexts,
} from "../support/product-pricing-gui.ts";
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

const suite = walkthroughSuite("textbook-sample-ma33");
/** The sample list, opened from the MA-4 company. */
const companies = () => `${suite.address}/#/companies?company=${suite.hosts["MA-4"]}`;
const sample = ma33ProductPricing;
const CHAPTER = "短期经营决策";
const ROUTE = "#/management/product-pricing";
const OPENER = ".pp-head .ai-interpret-open";

/** The MA-33 row follows MA-12 in MA's 短期经营决策 group; its link opens the filled page. */
async function openFromCatalogue(page: Page, language: Language) {
  const company = language === "zh" ? companyZh : companyEn;
  await page.goto(companies());
  const title = page.locator("th.textbook-chapter-title", { hasText: new RegExp(`^${CHAPTER}$`) });
  const chapter = page.locator("tbody.textbook-chapter").filter({ has: title });
  const open = (id: string) => `${company["co.open"]} ${id}`;
  const link = chapter.getByRole("link", { name: open("MA-33"), exact: true });
  await visible(link);
  const links = await chapter
    .getByRole("link")
    .evaluateAll((all) => all.map((a) => a.getAttribute("aria-label")));
  const ma12 = links.indexOf(open("MA-12"));
  assert.ok(
    ma12 >= 0 && links.indexOf(open("MA-33")) > ma12,
    `MA-33 follows MA-12 in ${CHAPTER}: ${links.join(" | ")}`,
  );
  await link.click();
  await page.waitForURL((url) => url.hash.startsWith(ROUTE) && !url.href.includes("sample="));
  await visible(costPlusTable(page, language));
  assert.ok(!page.url().includes("sample="), "MA-33: the address keeps no sample");
  await expectMa33Inputs(page, sample.inputs, "MA-33 opened");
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

/** ✦ by Enter: the answer quotes UMC, TC, gap, P1, TP and all three sentences. */
async function interpretSample(page: Page, language: Language, writes: WriteGuard) {
  const star = opener(page, language);
  await visible(star);
  assert.notEqual(await star.getAttribute("aria-disabled"), "true", "MA-33: ✦ enabled");
  const { inputs, expected } = sample;
  const amounts = [
    expected.unitManufacturingCost,
    expected.targetCost,
    expected.costGap,
    expected.fullCostPlusPrice,
    productPricingFieldText("targetPrice", inputs.targetPrice),
  ];
  const quotes = [...amounts.map(money), ...claimSentences(language, sample)];
  const at = `MA-33 ${language} with ✦`;
  const whileOpen = async (panel: Locator) => {
    await expectInView(costPlusTable(page, language), panel, at);
    await expectNoOverflow(page, at);
  };
  const name = ppTexts[language]["pp.explain"];
  await interpretStatements(page, writes, "MA-33", quotes, name, whileOpen, language);
}

/** Step 4: tm → 20 and m1 → 25 (c) turn both claims to "not above". */
async function expectClaimsChange(page: Page, language: Language) {
  await fillMa33(page, { fullCostMarkup: "25", targetMargin: "20" });
  await expectPricing(page, language, ma33Contrasts.priceAtTarget, `MA-33 ${language} c`);
  await expectNoOverflow(page, `MA-33 ${language} c`);
}

/** Step 5: TP cleared names the target price as missing; "175%" names it as to fix. */
async function expectRefusals(page: Page, language: Language) {
  await field(page, "targetPrice").fill("");
  const missing = fieldReason(language, "missing", "targetPrice");
  await expectBlocked(page, language, missing, `MA-33 ${language} TP cleared`);
  await field(page, "targetPrice").fill("175%");
  const fix = fieldReason(language, "fix", "targetPrice");
  await expectBlocked(page, language, fix, `MA-33 ${language} TP 175%`);
}

function sampleCase(language: Language, theme: Theme) {
  const name = `textbook-sample-ma33-${language}`;
  test(`MA-33 from the sample list to ✦, a changed claim and a refusal (${language}, ${theme})`, async () => {
    await runCase(suite.options(name, language, theme), async (page) => {
      const writes = suite.guard();
      await teachingOn(page, language, theme);
      await openFromCatalogue(page, language);
      await expectNoOverflow(page, `MA-33 ${language} opened`);
      await expectPricing(page, language, sample, `MA-33 ${language}`);
      await interpretSample(page, language, writes);
      await writes.unchanged(`MA-33 ${language} edits`, async () => {
        await expectClaimsChange(page, language);
        await expectRefusals(page, language);
      });
    });
  }, 90_000);
}

sampleCase("zh", "red");
sampleCase("en", "green");
