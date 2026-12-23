// FAMA-10 (D891, D892): the management accounting textbook samples in real Chrome over a demo-AI
// server, by mouse (en, green), and ✦ without principles when teaching is off; nothing is written
// (D859). The FA samples: textbook-walkthrough-fa-gui. Saving, the list and deep-link prefills:
// textbook-gui and companies-textbook-gui tests.
// FAMA-56 (D1195): MA-23, the cost of capital, by keyboard after MA-22, 390 px in en green and zh red.
// It took the one MA case past 90 s, so (D1134, as the FA walk) it splits at MA-12 / MA-13; a new MA
// sample goes at the end of the last case; split again once a case passes 60 s.
// FAMA-57 (D1213): MA-24, economic value added, by keyboard after MA-23; 390 px in en green and zh red.
// FAMA-60 (D1232): MA-25, the credit policy decision, by keyboard after MA-24; 390 px in both, 1180 px zh.
// FAMA-61 (D1233): MA-26, the optimal cash balance, by keyboard after MA-25; 390 px in both, 1180 px zh.
// FAMA-65 (D1258): MA-27, financial leverage, by keyboard after MA-26; 390 px wN zh green, wA zh red, wS en.
// FAMA-68 (D1265): MA-28, the dividend policies, by keyboard after MA-27; 390 px w3 zh green, w1 zh red, w2 en.
// FAMA-70 (D1278): MA-29, the funding need forecast, by keyboard after MA-28; 390 px w2 zh green, w1 zh red, w3 en red.
// FAMA-71 (D1285): MA-30, the bond valuation, by keyboard after MA-29; 390 px w1 zh green, w2 en red, n3 in both.
// FAMA-72 (D1290): MA-31, the stock valuation, by keyboard after MA-30; 390 px w1 zh green, w2 en red, n4 in both.
// FAMA-73 (D1299): MA-32, the enterprise valuation, by keyboard after MA-31; 390 px w1 zh green, w2 en red, n4 in both.
// FAMA-76 (D1310): MA-33, the product pricing, by keyboard after MA-32; 390 px w1 zh green, w2 en red, n3 in both.
// FAMA-77 (D1311): MA-34, the lease or buy, by keyboard in its own case walkthrough-ma-5 (D1134); 390 px w1 zh green, w3 en red, n3 in both.
// FAMA-78 (D1312): MA-35, the option valuation, by keyboard in its own case walkthrough-ma-6 (D1134); 390 px w1 zh green, w2 en red, n3 in both.
// FAMA-80 (D1316): MA-36, the sustainable growth rate, by keyboard in its own case walkthrough-ma-7 (D1134); 390 px w1 zh green, w2 en red, n3 in both.
// FAMA-81 (D1319): MA-37, the short-term financing, by keyboard in its own case walkthrough-ma-8 (D1134); 390 px w1 zh green, w2 en red, n3 in both.
// FAMA-83 (D1322): MA-38, the portfolio risk and return, by keyboard in its own case walkthrough-ma-9 (D1134); 390 px w1 zh green, w2 en red, n3 in both.
// FAMA-85 (D1327): MA-39, the convertible bond financing, by keyboard in its own case walkthrough-ma-10 (D1134); 390 px wC in both, k10 en red, n3 in both.
// FAMA-87 (D1332): MA-40, the project sensitivity analysis, by keyboard in its own case walkthrough-ma-11 (D1134); 390 px w and the sample in both, n10 en red, x and n3 in both.
// FAMA-89 (D1337): MA-41, the managerial statement analysis, by keyboard in its own case walkthrough-ma-12 (D1134); 390 px w zh green, w en red, the sample and n4 in both.
// It took the MA-13 case past 60 s, so (D1134) it splits again at MA-19 / MA-20.
// MA-30 took the MA-20 case to 59 s, so (D1134) it splits again at MA-24 / MA-25.
import assert from "node:assert/strict";
import { test } from "vitest";
import type { Page } from "playwright";
import {
  ma1Cvp,
  ma1Figures,
  ma2Figures,
  ma2StandardCost,
  ma3Allocation,
  ma3Figures,
  ma4Budget,
} from "@erp/core/textbook";
import { budgetDraftLabels } from "../../../web/src/management/budget-ai-labels.ts";
import { budgetEn } from "../../../web/src/management/budget-labels.ts";
import { cvpEn, cvpZh } from "../../../web/src/management/cvp-labels.ts";
import { segmentsEn } from "../../../web/src/management/segments-labels.ts";
import { varianceEn } from "../../../web/src/management/variance-labels.ts";
import { companyEn, companyZh } from "../../../web/src/ui/company-labels.ts";
import { button, runCase, visible } from "../support/business-events-gui.ts";
import {
  expectTheme,
  figure,
  type WriteGuard,
  interpretByMouse,
  money,
  teachingOn,
} from "../support/textbook-walkthrough.ts";
import * as samples from "../support/textbook-walkthrough-samples.ts";
import { MONTH, walkthroughSuite } from "../support/textbook-walkthrough-suite.ts";

const suite = walkthroughSuite("walkthrough-ma");
/** The sample list, opened from the MA-4 company. */
const companies = () => `${suite.address}/#/companies?company=${suite.hosts["MA-4"]}`;

/** MA-1 from the list's deep link: ✦ quotes contribution, break-even, safety and leverage. */
async function walkMa1(page: Page, writes: WriteGuard) {
  await page.goto(companies());
  await page.getByRole("link", { name: `${companyEn["co.open"]} MA-1`, exact: true }).click();
  const keys = ["unitContribution", "breakEvenVolume", "breakEvenSales", "operatingLeverage"];
  const quotes = keys.map((key) => money(figure(ma1Figures(ma1Cvp), key)));
  quotes.push(`${money(figure(ma1Figures(ma1Cvp), "marginOfSafetyRatio"))}%`);
  const opener = button(page, `✦ ${cvpEn["cvp.explain"]}`);
  await interpretByMouse(page, writes, opener, { language: "en", quotes, teaching: true });
}

/** MA-2: standard and actual cost on the page, the four variances in the ✦ answer. */
async function walkMa2(page: Page, writes: WriteGuard) {
  await page.goto(companies());
  await page.getByRole("link", { name: `${companyEn["co.open"]} MA-2`, exact: true }).click();
  const figures = ma2Figures(ma2StandardCost);
  const [totals = ""] = varianceEn["variance.totals"]
    .replace("{standard}", money(figure(figures, "standardCost")))
    .replace("{actual}", money(figure(figures, "actualCost")))
    .split(" {currency}");
  await visible(page.getByText(totals, { exact: false }));
  const quotes = Object.values(ma2StandardCost.expected.variances).map(money);
  // The variance page keeps InterpretButton's default words.
  const opener = button(page, "✦ AI interpret");
  await interpretByMouse(page, writes, opener, { language: "en", quotes, teaching: true });
}

/** MA-3 before allocation: ✦ quotes the cost to allocate, both departments and the total. */
async function walkMa3(page: Page, writes: WriteGuard) {
  await page.goto(`${suite.address}/#/management/segments?company=${suite.hosts["MA-3"]}`);
  await page.getByLabel(segmentsEn["seg.month"], { exact: true }).selectOption(MONTH);
  await visible(page.getByRole("table", { name: new RegExp(` · ${MONTH}`, "u") }));
  const keys = ["allocatedCost", "salesProfitBefore", "designProfitBefore", "totalProfit"];
  const quotes = keys.map((key) => money(figure(ma3Figures(ma3Allocation), key)));
  const opener = button(page, `✦ ${segmentsEn["seg.explain"]}`);
  await interpretByMouse(page, writes, opener, { language: "en", quotes, teaching: true });
}

const budgetUrl = (month: string) =>
  `${suite.address}/#/management/budget?company=${suite.hosts["MA-4"]}&month=${month}`;
const budgetCell = (page: Page, code: string) =>
  page.getByRole("textbox", { name: new RegExp(`^${code} .* ${budgetEn["budget.budget"]}$`, "u") });
const budgetRow = (page: Page, name: RegExp) => page.getByRole("table").getByRole("row", { name });

/** Each expense account's (5xxx) amount in the page's "Actual" column, without separators. */
async function expenseActuals(page: Page) {
  const headers = await page.getByRole("table").getByRole("columnheader").allTextContents();
  // The account column is a row header, so data cells start one column later.
  const actual = headers.indexOf(budgetEn["budget.actual"]) - 1;
  const amounts = new Map<string, string>();
  for (const row of await budgetRow(page, /^5\d{3} /u).all()) {
    const code = ((await row.getByRole("rowheader").textContent()) ?? "").slice(0, 4);
    const text = (await row.getByRole("cell").nth(actual).textContent()) ?? "";
    amounts.set(code, text.replaceAll(",", ""));
  }
  return amounts;
}

/**
 * MA-4 January: the page's profit row from the constants, ✦ quotes revenue's variance and rate.
 * Returns January's expense actuals, which the February draft must copy.
 */
async function walkMa4(page: Page, writes: WriteGuard) {
  await page.goto(budgetUrl(MONTH));
  const { revenue, profit } = ma4Budget.expected;
  const profitRow = budgetRow(page, new RegExp(`^${budgetEn["budget.profit"]}`, "u"));
  await visible(profitRow);
  const amounts = [profit.budget, profit.actual, profit.variance, profit.rate].map(money);
  assert.ok(((await profitRow.textContent()) ?? "").includes(amounts.join("")), "profit row");
  const quotes = [money(revenue.variance), `${money(revenue.rate)}%`];
  const opener = button(page, `✦ ${budgetEn["budget.explain"]}`);
  await interpretByMouse(page, writes, opener, { language: "en", quotes, teaching: true });
  return expenseActuals(page);
}

/** MA-4 February drafted by the demo AI from January's actual; filled, marked, never saved. */
async function draftMa4(page: Page, writes: WriteGuard, januaryExpenses: Map<string, string>) {
  await page.goto(budgetUrl("2026-02"));
  await visible(budgetCell(page, "4000"));
  const draft = budgetDraftLabels;
  await writes.unchanged("MA-4 AI budget draft", async () => {
    await button(page, `✦ ${budgetEn["budget.aiDraft"]}`).click();
    const panel = page.getByRole("region", { name: `✦ ${draft.en.title}`, exact: true });
    await panel.getByRole("textbox").fill(draft.zh.example);
    await button(panel, `✦ ${draft.en.send}`).click();
    const marker = `✦ ${budgetEn["budget.aiCandidate"]}`;
    await visible(budgetRow(page, /^4000/u).getByText(marker));
    const { revenue, expense } = ma4Budget.expected;
    assert.equal(
      await budgetCell(page, "4000").inputValue(),
      (Number(revenue.actual) * 1.1).toFixed(2),
    );
    let total = 0;
    for (const [code, actual] of januaryExpenses) {
      assert.equal(await budgetCell(page, code).inputValue(), actual, `${code} = January actual`);
      total += Number(actual);
    }
    assert.equal(money(total.toFixed(2)), money(expense.actual), "expenses total January's");
  });
}

type Walk = (page: Page, writes: WriteGuard) => Promise<void>;

/** One case in en / green with teaching on, dialogs accepted and writes guarded. */
function walkthroughCase(name: string, samplesWalked: string, walk: Walk) {
  test(`management accounting with the mouse: ${samplesWalked} (en, green)`, async () => {
    await runCase(suite.options(name, "en", "green"), async (page) => {
      const writes = suite.guard();
      await teachingOn(page, "en", "green");
      page.on("dialog", (dialog) => void dialog.accept());
      await walk(page, writes);
    });
  }, 90_000);
}

walkthroughCase("walkthrough-ma", "MA-1 to MA-12", async (page, writes) => {
  await walkMa1(page, writes);
  await expectTheme(page, "green");
  await walkMa2(page, writes);
  await walkMa3(page, writes);
  await draftMa4(page, writes, await walkMa4(page, writes));
  const list = companies();
  await samples.walkMa5(page, writes, list);
  await samples.walkMa6(page, writes, list);
  await samples.walkMa7(page, writes, list);
  await samples.walkMa8(page, writes, list);
  await samples.walkMa9(page, writes, list);
  await samples.walkMa10(page, writes, list);
  await samples.walkMa11(page, writes, list);
  await samples.walkMa12(page, writes, list);
});

walkthroughCase("walkthrough-ma-2", "MA-13 to MA-19", async (page, writes) => {
  const list = companies();
  await samples.walkMa13(page, writes, list);
  await samples.walkMa14(page, writes, list);
  await samples.walkMa15(page, writes, list);
  await samples.walkMa16(page, writes, list);
  await samples.walkMa17(page, writes, list);
  await samples.walkMa18(page, writes, list);
  await samples.walkMa19(page, writes, list);
});

walkthroughCase("walkthrough-ma-3", "MA-20 to MA-24", async (page, writes) => {
  const list = companies();
  await samples.walkMa20(page, writes, list);
  await samples.walkMa21(page, writes, list);
  await samples.walkMa22(page, writes, list);
  await samples.walkMa23(page, writes, list);
  await samples.walkMa24(page, writes, list);
});

walkthroughCase("walkthrough-ma-4", "MA-25 to MA-33", async (page, writes) => {
  const list = companies();
  await samples.walkMa25(page, writes, list);
  await samples.walkMa26(page, writes, list);
  await samples.walkMa27(page, writes, list);
  await samples.walkMa28(page, writes, list);
  await samples.walkMa29(page, writes, list);
  await samples.walkMa30(page, writes, list);
  await samples.walkMa31(page, writes, list);
  await samples.walkMa32(page, writes, list);
  await samples.walkMa33(page, writes, list);
});

walkthroughCase("walkthrough-ma-5", "MA-34", async (page, writes) => {
  await samples.walkMa34(page, writes, companies());
});

walkthroughCase("walkthrough-ma-6", "MA-35", async (page, writes) => {
  await samples.walkMa35(page, writes, companies());
});

walkthroughCase("walkthrough-ma-7", "MA-36", async (page, writes) => {
  await samples.walkMa36(page, writes, companies());
});

walkthroughCase("walkthrough-ma-8", "MA-37", async (page, writes) => {
  await samples.walkMa37(page, writes, companies());
});

walkthroughCase("walkthrough-ma-9", "MA-38", async (page, writes) => {
  await samples.walkMa38(page, writes, companies());
});

walkthroughCase("walkthrough-ma-10", "MA-39", async (page, writes) => {
  await samples.walkMa39(page, writes, companies());
});

walkthroughCase("walkthrough-ma-11", "MA-40", async (page, writes) => {
  await samples.walkMa40(page, writes, companies());
});

walkthroughCase("walkthrough-ma-12", "MA-41", async (page, writes) => {
  await samples.walkMa41(page, writes, companies());
});

test("teaching off: the MA-1 answer has no accounting principles (zh, red)", async () => {
  await runCase(suite.options("walkthrough-teaching-off", "zh", "red"), async (page) => {
    const writes = suite.guard();
    await page.goto(companies());
    await page.getByRole("link", { name: `${companyZh["co.open"]} MA-1`, exact: true }).click();
    const quotes = [money(figure(ma1Figures(ma1Cvp), "breakEvenSales"))];
    const opener = button(page, `✦ ${cvpZh["cvp.explain"]}`);
    await interpretByMouse(page, writes, opener, { language: "zh", quotes, teaching: false });
    await expectTheme(page, "red");
  });
}, 90_000);
