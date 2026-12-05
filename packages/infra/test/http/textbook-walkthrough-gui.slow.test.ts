// FAMA-10 (D891, D892): one walk through the textbook samples in real Chrome over a real demo-AI
// server, starting from "generate textbook sample companies" as a student would. The financial
// accounting case (zh, red) uses the keyboard alone; the management accounting case (en, green)
// uses the mouse; a third case shows the ✦ answer without "accounting principles" when teaching is
// off. No AI touchpoint writes anything (all-table hash and data_version, D859); the generation is
// the positive control. Saving, the seven-row list and the deep links' prefills belong to
// textbook-gui.slow.test.ts and companies-textbook-gui.slow.test.ts and are not repeated here.
import { join } from "node:path";
import assert from "node:assert/strict";
import { afterAll, beforeAll, onTestFinished, test, vi } from "vitest";
import type { Page } from "playwright";
import { MasterDataService } from "@erp/core/application";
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
import type { Language } from "../../../web/src/ui/index.ts";
import {
  button,
  type Phase,
  runCase,
  type Theme,
  visible,
} from "../support/business-events-gui.ts";
import { migrateFile } from "../support/textbook-http.ts";
import {
  expectTheme,
  figure,
  generateSamples,
  guardWrites,
  type Hosts,
  type WriteGuard,
  interpretByMouse,
  money,
  teachingOn,
} from "../support/textbook-walkthrough.ts";
import {
  draftFa1,
  fillFa2,
  interpretFa3,
  interpretFa4,
} from "../support/textbook-walkthrough-keys.ts";
import { walkFa5 } from "../support/textbook-walkthrough-fa5.ts";
import { walkFa6 } from "../support/textbook-walkthrough-fa6.ts";
import { walkMa5 } from "../support/textbook-walkthrough-ma5.ts";
import { walkMa6 } from "../support/textbook-walkthrough-ma6.ts";
import { walkMa7 } from "../support/textbook-walkthrough-ma7.ts";
import { walkMa8 } from "../support/textbook-walkthrough-ma8.ts";
import { diagnostics, guiPhase } from "../support/trade-gui/diagnostics.ts";
import { type Server, closeAll, guiHarness, serveFile } from "../support/trade-gui/harness.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";

const phase: Phase = (name, started) => guiPhase("walkthrough", name, started);
const log = diagnostics("walkthrough");
const harness = guiHarness(phase, log);
const servers: Server[] = [];
const MONTH = "2026-01";
let filename = "";
let address = "";
let hosts: Hosts;

const options = (name: string, language: Language, theme: Theme) =>
  ({ launching: harness.launching, phase, log, name, language, theme }) as const;

beforeAll(async () => {
  const started = performance.now();
  filename = join(harness.directory, "walkthrough.sqlite");
  await migrateFile(filename);
  const store = createMasterDataStore({ filename });
  try {
    await new MasterDataService(store).initialize(2026);
  } finally {
    await store.close();
  }
  vi.stubEnv("AI_PROVIDER", "demo");
  address = await (await serveFile(harness.webRoot, servers, filename)).listen();
  hosts = await generateSamples(options("walkthrough-generate", "zh", "red"), address, filename);
  phase("database", started);
}, 60_000);
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeAll(undefined, servers);
});

/** A write guard closed when the test ends. */
function guard() {
  const writes = guardWrites(filename);
  onTestFinished(writes.close);
  return writes;
}

test("financial accounting with the keyboard only: FA-1, FA-3, FA-4, FA-5, FA-6, FA-2 (zh, red)", async () => {
  await runCase(options("walkthrough-fa", "zh", "red"), async (page, t) => {
    const writes = guard();
    await teachingOn(page, "zh", "red");
    page.on("dialog", (dialog) => void dialog.accept());
    const fa1 = hosts["FA-1"];
    await draftFa1(page, t, writes, `${address}/#/journals?company=${fa1}`);
    await expectTheme(page, "red");
    await interpretFa3(page, writes, { address, host: hosts["FA-3"], month: MONTH });
    await interpretFa4(page, writes, { address, host: fa1, month: MONTH });
    await walkFa5(page, writes, { address, host: hosts["FA-2"], month: MONTH });
    await walkFa6(page, writes, { address, host: hosts["FA-2"] });
    await fillFa2(page, t, writes, hosts["FA-2"]);
  });
}, 90_000);

/** MA-1 from the list's deep link: ✦ quotes contribution, break-even, safety and leverage. */
async function walkMa1(page: Page, writes: WriteGuard) {
  await page.goto(`${address}/#/companies?company=${hosts["MA-4"]}`);
  await page.getByRole("link", { name: `${companyEn["co.open"]} MA-1`, exact: true }).click();
  const keys = ["unitContribution", "breakEvenVolume", "breakEvenSales", "operatingLeverage"];
  const quotes = keys.map((key) => money(figure(ma1Figures(ma1Cvp), key)));
  quotes.push(`${money(figure(ma1Figures(ma1Cvp), "marginOfSafetyRatio"))}%`);
  const opener = button(page, `✦ ${cvpEn["cvp.explain"]}`);
  await interpretByMouse(page, writes, opener, { language: "en", quotes, teaching: true });
}

/** MA-2: standard and actual cost on the page, the four variances in the ✦ answer. */
async function walkMa2(page: Page, writes: WriteGuard) {
  await page.goto(`${address}/#/companies?company=${hosts["MA-4"]}`);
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
  await page.goto(`${address}/#/management/segments?company=${hosts["MA-3"]}`);
  await page.getByLabel(segmentsEn["seg.month"], { exact: true }).selectOption(MONTH);
  await visible(page.getByRole("table", { name: new RegExp(` · ${MONTH}`, "u") }));
  const keys = ["allocatedCost", "salesProfitBefore", "designProfitBefore", "totalProfit"];
  const quotes = keys.map((key) => money(figure(ma3Figures(ma3Allocation), key)));
  const opener = button(page, `✦ ${segmentsEn["seg.explain"]}`);
  await interpretByMouse(page, writes, opener, { language: "en", quotes, teaching: true });
}

const budgetUrl = (month: string) =>
  `${address}/#/management/budget?company=${hosts["MA-4"]}&month=${month}`;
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

test("management accounting with the mouse: MA-1 to MA-8 (en, green)", async () => {
  await runCase(options("walkthrough-ma", "en", "green"), async (page) => {
    const writes = guard();
    await teachingOn(page, "en", "green");
    page.on("dialog", (dialog) => void dialog.accept());
    await walkMa1(page, writes);
    await expectTheme(page, "green");
    await walkMa2(page, writes);
    await walkMa3(page, writes);
    await draftMa4(page, writes, await walkMa4(page, writes));
    const list = `${address}/#/companies?company=${hosts["MA-4"]}`;
    await walkMa5(page, writes, list);
    await walkMa6(page, writes, list);
    await walkMa7(page, writes, list);
    await walkMa8(page, writes, list);
  });
}, 90_000);

test("teaching off: the MA-1 answer has no accounting principles (zh, red)", async () => {
  await runCase(options("walkthrough-teaching-off", "zh", "red"), async (page) => {
    const writes = guard();
    await page.goto(`${address}/#/companies?company=${hosts["MA-4"]}`);
    await page.getByRole("link", { name: `${companyZh["co.open"]} MA-1`, exact: true }).click();
    const quotes = [money(figure(ma1Figures(ma1Cvp), "breakEvenSales"))];
    const opener = button(page, `✦ ${cvpZh["cvp.explain"]}`);
    await interpretByMouse(page, writes, opener, { language: "zh", quotes, teaching: false });
    await expectTheme(page, "red");
  });
}, 90_000);
