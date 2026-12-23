// FAMA-90 (D1340) acceptance #9: the FA-44 teaching sample end to end in real Chrome over a
// demo-AI server, once in Chinese (red) and once in English (green). "Open FA-44" in the companies
// list, in FA's group 收入 right after FA-21, lands on the variable-consideration page with the
// expected-value method chosen, all nine inputs filled and no `sample` left in the address; the
// outcomes table (0.00, 30,000.00, 100,000.00, expected value 130,000.00) and the transaction price
// table (most likely 200,000.00, constrained 30,000.00, transaction price 1,100,000.00) match the
// sample's, the claims are binding and mostLikelyHigher and the rounding footnote shows. ✦ opens by
// Enter and its answer quotes 130,000.00, 200,000.00, 100,000.00, 1,100,000.00, the estimates
// sentence and both claims verbatim; Esc returns focus to ✦. C 150,000 (a) says notBinding and ✦
// quotes 1,130,000.00; the sample again with probabilities 50 / 30 / 20 (d) says notBinding and
// expectedHigher and ✦ quotes 70,000.00 and 1,070,000.00. The sample again with p3 49.99 (x1)
// leaves only the probability_sum text and blocks ✦ as out of scope: it stays in the Tab order
// with aria-disabled, its title and accessible description the same, and neither Enter nor a click
// asks the AI; p3 back to 50 and C cleared names C as missing; C back and p1 12.345 (n4) names
// outcome 1's probability to fix. Every step checks the outcomes table in view under ✦ and no
// overflow. Nothing is written.
import assert from "node:assert/strict";
import { test } from "vitest";
import type { Locator, Page } from "playwright";
import {
  type VariableConsiderationContrast,
  fa44Contrasts,
  fa44VariableConsideration,
} from "@erp/core/textbook";
import { companyEn, companyZh } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectInView, expectNoOverflow } from "../support/ai-interpret-layout.ts";
import {
  expectBlockedReason,
  expectFa44Inputs,
  expectRuleBreak,
  expectVariableConsideration,
  fieldReason,
  fillFa44,
  firstTable,
  opener,
  sampleButton,
  vcTexts,
} from "../support/variable-consideration-gui.ts";
import { claimSentences, estimatesSentence } from "../support/variable-consideration-gui-cells.ts";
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

const suite = walkthroughSuite("textbook-sample-fa44");
/** The sample list, opened from the FA-2 company. */
const companies = () => `${suite.address}/#/companies?company=${suite.hosts["FA-2"]}`;
const sample = fa44VariableConsideration;
const { a, d } = fa44Contrasts;
const CHAPTER = "收入";
const ROUTE = "#/variable-consideration";
const OPENER = ".vc-head .ai-interpret-open";

/** The FA-44 row, in FA's 收入 group, comes right after FA-21; its link opens the page. */
async function openFromCatalogue(page: Page, language: Language) {
  const company = language === "zh" ? companyZh : companyEn;
  await page.goto(companies());
  const title = page.locator("th.textbook-chapter-title", { hasText: new RegExp(`^${CHAPTER}$`) });
  const chapter = page.locator("tbody.textbook-chapter").filter({ has: title });
  const link = chapter.getByRole("link", { name: `${company["co.open"]} FA-44`, exact: true });
  await visible(link);
  await visible(chapter.getByRole("link", { name: `${company["co.open"]} FA-21`, exact: true }));
  const opens = (
    await page
      .getByRole("link")
      .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("aria-label") ?? ""))
  ).filter((text) => text.startsWith(`${company["co.open"]} `));
  const [fa21, fa44] = ["FA-21", "FA-44"].map((id) => opens.indexOf(`${company["co.open"]} ${id}`));
  assert.ok(fa21 !== -1 && fa44 === (fa21 ?? -1) + 1, `FA-44 comes right after FA-21: ${opens}`);
  const section = chapter.locator(
    "xpath=preceding-sibling::tbody[contains(@class,'textbook-section')][1]",
  );
  const heading = (await section.textContent()) ?? "";
  assert.ok(heading.includes(company["tb.sectionFa"]), `FA-44 is listed under ${heading}`);
  await link.click();
  // The page cleans `sample` from the address after loading it: wait for that, never read it once.
  await page.waitForURL((url) => url.hash.startsWith(ROUTE) && !url.href.includes("sample="));
  await visible(firstTable(page, language));
  assert.ok(!page.url().includes("sample="), "FA-44: the address keeps no sample");
  await expectFa44Inputs(page, sample.inputs, "FA-44 opened");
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

type Interpreted = { id: string; contrast: VariableConsiderationContrast; quotes: string[] };

/** ✦ by Enter: the answer quotes `quotes`, the estimates and the claims; the outcomes in view. */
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
  const figures = quotes.map(money);
  const said = [...figures, estimatesSentence(language, contrast)];
  said.push(...claimSentences(language, contrast));
  const name = vcTexts[language]["vc.explain"];
  await interpretStatements(page, writes, id, said, name, whileOpen, language);
}

/** Reloads the sample by its button and checks it is back. */
async function reloadSample(page: Page, language: Language, at: string) {
  await sampleButton(page, language).click();
  await expectVariableConsideration(page, language, sample, at);
}

/** Step 4: C 150,000 (a) with ✦'s answer, then the sample with probabilities 50 / 30 / 20 (d). */
async function changeClaims(page: Page, language: Language, writes: WriteGuard) {
  await fillFa44(page, { constraintAmount: "150000" });
  await expectVariableConsideration(page, language, a, `FA-44 ${language} a`);
  await expectNoOverflow(page, `FA-44 ${language} a`);
  await interpretCase(page, language, writes, { id: "FA-44 a", contrast: a, quotes: ["1130000"] });
  await reloadSample(page, language, `FA-44 ${language} sample before d`);
  await fillFa44(page, { probability1: "50", probability2: "30", probability3: "20" });
  await expectVariableConsideration(page, language, d, `FA-44 ${language} d`);
  await expectNoOverflow(page, `FA-44 ${language} d`);
  const quotes = ["70000", "1070000"];
  await interpretCase(page, language, writes, { id: "FA-44 d", contrast: d, quotes });
}

/** Steps 5–6: p3 49.99 (x1) out of scope, then C cleared (missing), then p1 12.345 (n4). */
async function expectRefusals(page: Page, language: Language) {
  await reloadSample(page, language, `FA-44 ${language} sample before x1`);
  await fillFa44(page, { probability3: "49.99" });
  await expectRuleBreak(page, language, "probability_sum", `FA-44 ${language} x1`);
  const outOfScope = vcTexts[language]["vc.outOfScope"];
  await expectBlocked(page, language, outOfScope, `FA-44 ${language} x1`);
  await fillFa44(page, { probability3: "50", constraintAmount: "" });
  const missing = fieldReason(language, "missing", "constraintAmount");
  await expectBlocked(page, language, missing, `FA-44 ${language} C cleared`);
  await fillFa44(page, { constraintAmount: "100000", probability1: "12.345" });
  const fix = fieldReason(language, "fix", "probability1");
  await expectBlocked(page, language, fix, `FA-44 ${language} n4`);
}

function sampleCase(language: Language, theme: Theme) {
  const name = `textbook-sample-fa44-${language}`;
  test(`FA-44 from the sample list to ✦, changed claims and the refusals (${language}, ${theme})`, async () => {
    await runCase(suite.options(name, language, theme), async (page) => {
      const writes = suite.guard();
      await teachingOn(page, language, theme);
      await openFromCatalogue(page, language);
      await expectNoOverflow(page, `FA-44 ${language} opened`);
      await expectVariableConsideration(page, language, sample, `FA-44 ${language}`);
      const quotes = ["130000", "200000", "100000", "1100000"];
      await interpretCase(page, language, writes, { id: "FA-44", contrast: sample, quotes });
      await changeClaims(page, language, writes);
      await writes.unchanged(`FA-44 ${language} refusals`, () => expectRefusals(page, language));
    });
  }, 120_000);
}

sampleCase("zh", "red");
sampleCase("en", "green");
