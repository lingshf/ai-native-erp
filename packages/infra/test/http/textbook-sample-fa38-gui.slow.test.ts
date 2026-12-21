// FAMA-75 (D1309) acceptance #9: the FA-38 teaching sample end to end in real Chrome over a
// demo-AI server, once in Chinese (red) and once in English (green). "Open FA-38" in the companies
// list, in FA's group 租赁 after FA-14, lands on the lessor lease with all five inputs filled and
// no `sample` left in the address; the classification table says a finance lease, the investment
// table has G, N and UF, the schedule's five rows match the sample's and the two claims say both
// tests are met. ✦ opens by Enter and its answer quotes 421,236.38, 436,181.54, 520,000.00,
// 83,818.46 and the three sentences verbatim; Esc returns focus to ✦. L → 7 and U → 200000 (c)
// turn it into an operating lease without a schedule, and ✦ then says the operating detail.
// L → 6 and n → 7 (n4) block ✦ as out of scope: it stays in the Tab order with aria-disabled, its
// title and accessible description the same, and neither Enter nor a click asks the AI; with n
// back to 5, clearing U names the unguaranteed residual. Nothing is written (D859).
import assert from "node:assert/strict";
import { test } from "vitest";
import type { Locator, Page } from "playwright";
import {
  fa38Contrasts,
  fa38LessorLease,
  fa38Rows,
  type LessorLeaseContrast,
} from "@erp/core/textbook";
import { companyEn, companyZh } from "../../../web/src/ui/company-labels.ts";
import type { Language } from "../../../web/src/ui/index.ts";
import { expectInView, expectNoOverflow } from "../support/ai-interpret-layout.ts";
import {
  claimSentences,
  classificationTable,
  expectBlockedReason,
  expectFa38Inputs,
  expectLessorLease,
  expectRuleBreak,
  field,
  fieldReason,
  llTexts,
  opener,
} from "../support/lessor-lease-gui.ts";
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

const suite = walkthroughSuite("textbook-sample-fa38");
/** The sample list, opened from the FA-2 company. */
const companies = () => `${suite.address}/#/companies?company=${suite.hosts["FA-2"]}`;
const sample = fa38LessorLease;
const operating = fa38Contrasts.operating;
const CHAPTER = "租赁";
const ROUTE = "#/lessor-lease";
const OPENER = ".ll-head .ai-interpret-open";

/** The FA-38 row follows FA-14 in FA's 租赁 group; its link opens the filled page. */
async function openFromCatalogue(page: Page, language: Language) {
  const company = language === "zh" ? companyZh : companyEn;
  await page.goto(companies());
  const title = page.locator("th.textbook-chapter-title", { hasText: new RegExp(`^${CHAPTER}$`) });
  const chapter = page.locator("tbody.textbook-chapter").filter({ has: title });
  const link = chapter.getByRole("link", { name: `${company["co.open"]} FA-38`, exact: true });
  await visible(link);
  const links = await chapter
    .getByRole("link")
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("aria-label") ?? ""));
  const order = ["FA-14", "FA-38"].map((id) => links.findIndex((text) => text.endsWith(id)));
  assert.ok(order[0] !== -1 && order[0] < (order[1] ?? -1), `FA-38 follows FA-14: ${links}`);
  const section = chapter.locator(
    "xpath=preceding-sibling::tbody[contains(@class,'textbook-section')][1]",
  );
  const heading = (await section.textContent()) ?? "";
  assert.ok(heading.includes(company["tb.sectionFa"]), `FA-38 is listed under ${heading}`);
  await link.click();
  await page.waitForURL((url) => url.hash.startsWith(ROUTE) && !url.href.includes("sample="));
  await visible(classificationTable(page, language));
  assert.ok(!page.url().includes("sample="), "FA-38: the address keeps no sample");
  await expectFa38Inputs(page, sample.inputs, "FA-38 opened");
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

/** ✦ by Enter: the answer quotes `amounts` and the case's three sentences; the table in view. */
async function interpretCase(
  page: Page,
  language: Language,
  writes: WriteGuard,
  { id, lease, amounts }: { id: string; lease: LessorLeaseContrast; amounts: readonly string[] },
) {
  const star = opener(page, language);
  await visible(star);
  assert.notEqual(await star.getAttribute("aria-disabled"), "true", `${id}: ✦ enabled`);
  const quotes = [...amounts.map(money), ...claimSentences(language, lease)];
  const at = `${id} ${language} with ✦`;
  const whileOpen = async (panel: Locator) => {
    await expectInView(classificationTable(page, language), panel, at);
    await expectNoOverflow(page, at);
  };
  const name = llTexts[language]["ll.explain"];
  await interpretStatements(page, writes, id, quotes, name, whileOpen, language);
}

/** L → 7 and U → 200000 (c): an operating lease, no schedule, and ✦'s operating detail. */
async function toOperating(page: Page, language: Language, writes: WriteGuard) {
  await field(page, "usefulLife").fill("7");
  await field(page, "unguaranteedResidual").fill("200000");
  const at = `FA-38 ${language} c`;
  await expectLessorLease(page, language, operating, at);
  await expectNoOverflow(page, at);
  await interpretCase(page, language, writes, { id: "FA-38 c", lease: operating, amounts: [] });
}

/** L → 6 and n → 7 (n4), then n back to 5 and U cleared: ✦ blocked for each reason in turn. */
async function expectRefusals(page: Page, language: Language) {
  await field(page, "usefulLife").fill("6");
  await field(page, "periods").fill("7");
  await expectRuleBreak(page, language, `FA-38 ${language} n4`);
  const outOfScope = llTexts[language]["ll.outOfScope"];
  await expectBlocked(page, language, outOfScope, `FA-38 ${language} n4`);
  await field(page, "periods").fill("5");
  await field(page, "unguaranteedResidual").fill("");
  const missing = fieldReason(language, "missing", "unguaranteedResidual");
  await expectBlocked(page, language, missing, `FA-38 ${language} U cleared`);
}

function sampleCase(language: Language, theme: Theme) {
  const name = `textbook-sample-fa38-${language}`;
  test(`FA-38 from the sample list to ✦ and its refusals (${language}, ${theme})`, async () => {
    await runCase(suite.options(name, language, theme), async (page) => {
      const writes = suite.guard();
      await teachingOn(page, language, theme);
      await openFromCatalogue(page, language);
      await expectNoOverflow(page, `FA-38 ${language} opened`);
      await expectLessorLease(page, language, sample, `FA-38 ${language}`, fa38Rows);
      const { expected } = sample;
      const amounts = [
        expected.receiptsPresentValue,
        expected.fairValue,
        expected.grossInvestment ?? "",
        expected.unearnedFinanceIncome ?? "",
      ];
      await interpretCase(page, language, writes, { id: "FA-38", lease: sample, amounts });
      await toOperating(page, language, writes);
      await writes.unchanged(`FA-38 ${language} refusals`, () => expectRefusals(page, language));
    });
  }, 120_000);
}

sampleCase("zh", "red");
sampleCase("en", "green");
