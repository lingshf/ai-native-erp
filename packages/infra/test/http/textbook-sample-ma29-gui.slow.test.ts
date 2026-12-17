// FAMA-70 (D1278): the MA-29 teaching sample end to end in real Chrome over a demo-AI server, once
// in Chinese (red) and once in English (green). "Open MA-29" in the companies list, under MA's
// chapter 财务报表分析和财务预测, lands on the funding need forecast with all seven inputs filled
// and no `sample` left in the address; the table shows ΔS 2,000,000.00 to E 340,000.00 and the two
// claims say sales increase and external financing is needed. ✦ opens by Enter and its answer
// quotes 800,000.00, 360,000.00, 340,000.00 and both claim sentences verbatim; Esc returns focus
// to ✦. S1 → 20,000,000.01 breaks the growth rule: ✦ stays in the Tab order with aria-disabled,
// its title and accessible description the out-of-scope reason, and neither Enter nor a click asks
// the AI; clearing S0 turns the reason into the incomplete one. Nothing is written (D859).
import assert from "node:assert/strict";
import { test } from "vitest";
import type { Locator, Page, Request } from "playwright";
import { ma29FundingNeedForecast } from "@erp/core/textbook";
import { companyEn, companyZh } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectInView, expectNoOverflow } from "../support/ai-interpret-layout.ts";
import { runCase, type Theme, visible } from "../support/business-events-gui.ts";
import {
  claimSentences,
  expectForecast,
  expectMa29Inputs,
  field,
  fnfTexts,
  forecastTable,
  opener,
} from "../support/funding-need-forecast-gui.ts";
import { interpretStatements, tabTo } from "../support/textbook-walkthrough-keys.ts";
import {
  interpretPanel,
  money,
  teachingOn,
  type WriteGuard,
} from "../support/textbook-walkthrough.ts";
import { walkthroughSuite } from "../support/textbook-walkthrough-suite.ts";

const suite = walkthroughSuite("textbook-sample-ma29");
/** The sample list, opened from the MA-4 company. */
const companies = () => `${suite.address}/#/companies?company=${suite.hosts["MA-4"]}`;
const sample = ma29FundingNeedForecast;
const CHAPTER = "财务报表分析和财务预测";
const ROUTE = "#/management/funding-need-forecast";
const INTERPRET = "/api/v1/ai/interpret";
const OPENER = ".fnf-head .ai-interpret-open";
const OUT_OF_SCOPE_SALES = "20000000.01";

/** The MA-29 row sits in MA's 财务报表分析和财务预测 chapter; its link opens the filled page. */
async function openFromCatalogue(page: Page, language: Language) {
  const company = language === "zh" ? companyZh : companyEn;
  await page.goto(companies());
  const title = page.locator("th.textbook-chapter-title", { hasText: new RegExp(`^${CHAPTER}$`) });
  const chapter = page.locator("tbody.textbook-chapter").filter({ has: title });
  const link = chapter.getByRole("link", { name: `${company["co.open"]} MA-29`, exact: true });
  await visible(link);
  const section = chapter.locator(
    "xpath=preceding-sibling::tbody[contains(@class,'textbook-section')][1]",
  );
  const heading = (await section.textContent()) ?? "";
  assert.ok(heading.includes(company["tb.sectionMa"]), `MA-29 is listed under ${heading}`);
  await link.click();
  await page.waitForURL((url) => url.hash.startsWith(ROUTE) && !url.href.includes("sample="));
  await visible(forecastTable(page, language));
  assert.ok(!page.url().includes("sample="), "MA-29: the address keeps no sample");
  await expectMa29Inputs(page, sample.inputs, "MA-29 opened");
}

/** ✦'s accessible description as Chrome computes it (here, from its title). */
async function accessibleDescription(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  try {
    const { root } = await cdp.send("DOM.getDocument", { depth: 0 });
    const { nodeId } = await cdp.send("DOM.querySelector", {
      nodeId: root.nodeId,
      selector: OPENER,
    });
    const { nodes } = await cdp.send("Accessibility.getPartialAXTree", {
      nodeId,
      fetchRelatives: false,
    });
    return nodes[0]?.description?.value;
  } finally {
    await cdp.detach();
  }
}

/** The /ai/interpret requests sent while `work` runs. */
async function interpretRequests(page: Page, work: () => Promise<void>) {
  const sent: string[] = [];
  const watch = (request: Request) => {
    if (new URL(request.url()).pathname.endsWith(INTERPRET)) sent.push(request.url());
  };
  page.on("request", watch);
  try {
    await work();
  } finally {
    page.off("request", watch);
  }
  return sent;
}

/** ✦ is blocked for `reason`: still reached by Tab, and neither Enter nor a click asks the AI. */
async function expectBlocked(page: Page, language: Language, reason: string, at: string) {
  const star = opener(page, language);
  await visible(star);
  assert.equal(await star.getAttribute("aria-disabled"), "true", `${at}: ✦ aria-disabled`);
  assert.equal(await star.getAttribute("title"), reason, `${at}: ✦ title`);
  assert.equal(await accessibleDescription(page), reason, `${at}: ✦ accessible description`);
  await visible(page.locator("p.fnf-note").getByText(reason, { exact: true }));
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

/** ✦ by Enter: the answer quotes N, RE, E and both claims; the table stays clear of the panel. */
async function interpretSample(page: Page, language: Language, writes: WriteGuard) {
  const star = opener(page, language);
  await visible(star);
  assert.notEqual(await star.getAttribute("aria-disabled"), "true", "MA-29: ✦ enabled");
  const { expected } = sample;
  const amounts = [
    expected.totalFinancingNeed,
    expected.retainedEarningsIncrease,
    expected.externalFinancing,
  ];
  const quotes = [...amounts.map(money), ...claimSentences(language, sample)];
  const at = `MA-29 ${language} with ✦`;
  const whileOpen = async (panel: Locator) => {
    await expectInView(forecastTable(page, language), panel, at);
    await expectNoOverflow(page, at);
  };
  const name = fnfTexts[language]["fnf.explain"];
  await interpretStatements(page, writes, "MA-29", quotes, name, whileOpen, language);
}

/** S1 past the growth rule, then S0 cleared: no table, ✦ blocked for each reason in turn. */
async function expectRefusals(page: Page, language: Language) {
  const t = fnfTexts[language];
  await field(page, "forecastSales").fill(OUT_OF_SCOPE_SALES);
  await visible(page.locator(".fnf-rules"));
  const rules = await page.locator(".fnf-rules li").allTextContents();
  assert.deepEqual(rules, [t["fnf.rule.growth_too_large"]], "MA-29 S1 too large: the rule");
  assert.equal(await forecastTable(page, language).count(), 0, "MA-29 S1 too large: no table");
  await expectBlocked(page, language, t["fnf.outOfScope"], `MA-29 ${language} out of scope`);
  await field(page, "baseSales").fill("");
  await expectBlocked(page, language, t["fnf.incomplete"], `MA-29 ${language} incomplete`);
}

function sampleCase(language: Language, theme: Theme) {
  const name = `textbook-sample-ma29-${language}`;
  test(`MA-29 from the sample list to ✦ and its refusals (${language}, ${theme})`, async () => {
    await runCase(suite.options(name, language, theme), async (page) => {
      const writes = suite.guard();
      await teachingOn(page, language, theme);
      await openFromCatalogue(page, language);
      await expectNoOverflow(page, `MA-29 ${language} opened`);
      await expectForecast(page, language, sample, `MA-29 ${language}`);
      await interpretSample(page, language, writes);
      await writes.unchanged(`MA-29 ${language} refusals`, () => expectRefusals(page, language));
    });
  }, 90_000);
}

sampleCase("zh", "red");
sampleCase("en", "green");
