// FA-37 (D1304) end to end in real Chrome over a demo-AI server, in Chinese with teaching on.
// One click generates four companies, TB01–TB04, and TB04 holds FA-37; the description above the
// button names no count. "打开 FA-37", after FA-41 in FA's group 职工薪酬 (FAMA-84), lands on
// TB04's journals; ✦ on the posted accrual A1 explains 5300 / 2013 and the period-end adjustment
// by keys only, Esc returns the focus to ✦ and nothing is written; the adjusted trial balance
// totals 734,800.00.
import assert from "node:assert/strict";
import { test } from "vitest";
import type { Page } from "playwright";
import { companyZh } from "../../../web/src/ui/company-labels.ts";
import { label } from "../../../web/src/ui/index.ts";
import { runCase, visible } from "../support/business-events-gui.ts";
import { interpretPostedJournal } from "../support/journal-interpret-gui.ts";
import { openFromList } from "../support/textbook-walkthrough-keys.ts";
import { teachingOn } from "../support/textbook-walkthrough.ts";
import { MONTH, walkthroughSuite } from "../support/textbook-walkthrough-suite.ts";

const suite = walkthroughSuite("textbook-fa37");
const CHAPTER = "职工薪酬";
const A1 = { sourceRef: "TEXTBOOK:FA-37:A1", date: "2026-01-31" } as const;
const A1_QUOTES = [
  "这张凭证记录了 2026-01-31 的 2 行分录，借贷各 4800.00。",
  "借记 5300 管理费用 4800.00",
  "贷记 2013 应付职工薪酬—累积带薪缺勤 4800.00",
  "应付职工薪酬—累积带薪缺勤增加记贷方。",
  "这是一张期末调整分录：按权责发生制把本期应承担的金额计入本期。",
];
const TRIAL_TOTAL = "734,800.00";

const host = () => suite.hosts["FA-37"];

/** The description names no count, and the one click made exactly TB01–TB04. */
async function expectFourCompanies(page: Page) {
  await page.goto(`${suite.address}/#/companies`);
  const description = companyZh["tb.description"];
  await visible(page.getByText(description, { exact: true }));
  assert.doesNotMatch(description, /[一二三四五]家|\d+\s*家|TB\d/u, "no company count");
  const codes = new Set(Object.values(suite.hosts));
  assert.deepEqual([...codes].sort(), ["TB01", "TB02", "TB03", "TB04"]);
  assert.equal(host(), "TB04", "TBnn+3 holds FA-37");
}

/** FA's 职工薪酬 group holds FA-41, then FA-37 (FAMA-84); FA-37's "打开" opens TB04's journals. */
async function openFa37(page: Page) {
  await page.goto(`${suite.address}/#/companies?company=${host()}`);
  const title = page.locator("th.textbook-chapter-title", { hasText: new RegExp(`^${CHAPTER}$`) });
  const chapter = page.locator("tbody.textbook-chapter").filter({ has: title });
  const links = chapter.getByRole("link", { name: new RegExp(`^${companyZh["co.open"]} `, "u") });
  await visible(links.first());
  const names = await links.evaluateAll((all) =>
    all.map((link) => link.getAttribute("aria-label")),
  );
  const expected = ["FA-41", "FA-37"].map((id) => `${companyZh["co.open"]} ${id}`);
  assert.deepEqual(names, expected, `${CHAPTER} holds FA-41, then FA-37`);
  const opened = { address: suite.address, host: host() };
  await openFromList(page, opened, "FA-37", `#/journals?company=${host()}`);
}

/** The adjusted trial balance's debit and credit totals. */
async function expectAdjustedTrial(page: Page) {
  const query = `company=${host()}&month=${MONTH}&stage=adjusted`;
  await page.goto(`${suite.address}/#/ledger-reports?${query}`);
  for (const side of [label("zh", "journal.debit"), label("zh", "journal.credit")]) {
    const kpi = page.locator("dl.kpis > div.kpi").filter({
      has: page.locator("dt", { hasText: new RegExp(`^${side}$`) }),
    });
    await visible(kpi.getByText(TRIAL_TOTAL, { exact: true }));
  }
}

test("FA-37: four companies, the 职工薪酬 group, ✦ on A1 and the adjusted trial (zh, red)", async () => {
  await runCase(suite.options("textbook-fa37-zh", "zh", "red"), async (page) => {
    await teachingOn(page, "zh", "red");
    await expectFourCompanies(page);
    await openFa37(page);
    const journal = { ...A1, address: suite.address, filename: suite.filename, host: host() };
    await interpretPostedJournal(page, journal, {
      language: "zh",
      teaching: true,
      quotes: A1_QUOTES,
    });
    await expectAdjustedTrial(page);
  });
}, 90_000);
