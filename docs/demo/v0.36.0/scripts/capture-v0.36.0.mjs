// v0.36.0 Demo capture (release docs, not product or CI code). Derived from the v0.34.0 script (D941/D941a
// guards kept); it must not run outside a D442 slot. Real Chrome, 1440 wide, zh/red
// and en/green. AI is visible in every shot (the demo AI badge). Scenes: the 10-row catalogue
// (FAMA-11/12/13), MA-5 flexible budget and its demo-AI interpretation, MA-6 capital budgeting and
// its interpretation, FA-4 indirect cash flow with the interpretation, an AI-13 payment candidate
// filled into the settlement page, teaching off, the FOCUS-03 keyboard-send focus, FA-5 ratio analysis and MA-7
// activity-based costing (scenes 08, 09), the v0.29.0 scenes FA-6 bank
// reconciliation (FAMA-16, scene 10) and MA-8 process costing (FAMA-17, scene 11), and the v0.30.0 scenes: the 16-row
// catalogue (scene 01), FA-7 bad debt allowance (FAMA-18, scene 12) and MA-9 special order (FAMA-19, scene 13). The
// calculator scenes are opened from the catalogue link and each has its demo-AI interpretation.
// Every shot waits for a named element (never only network idle) and asserts the badge is inside
// the viewport, the catalogue is not cropped, and the language/theme/teaching preferences.
// All server writes belong to the runner (seed); the teaching-sample generation writes through
// the UI, as in v0.26.0, and is disclosed in the run-through.
// v0.36.0 scenes (S49): the 29-row catalogue (scene 01, FA-13 and FA-14 joined; CATALOGUE_ROWS), FA-12 equity method (32), FA-13 consolidation elimination (33), FA-14 lease liability (34), GL-COST-01 cost posting preview with ✦ (35) and post then reverse (36, writes through the UI to the temporary account only; prepare.mjs creates its six accounts), and the 回顾 A4 scrolled re-shoot of scene 28 (English, wide table: only the .grid-wrap scrolls, the last column header must be inside it). Selectors for 32-36 come from source and are proven only by the real-browser rehearsal (D1036 ①).
// v0.35.0 scenes (S48): the 27-row catalogue (scene 01, FA-11, MA-15 and FA-12 joined; asserted in the three places of that scene), FA-11 deferred tax (26), MA-15 job order costing (27), MA-14 transfer pricing (28, the D1028 gap), the AI-19 order-list ✦ (29, the D1030 gap), the AI-20 quote-list ✦ (30) and the AI-21 invoice-detail ✦ (31; Esc closes only the ✦ panel). Scenes 21-25 as in v0.34.0. Selectors for 26-31 come from source and are proven only by the real-browser rehearsal (D1036 ①).
// v0.33.0 scenes: the 23-row catalogue (scene 01), MA-13 investment centre performance (scene 20, opened from the catalogue link, ✦ quoting ROI and residual income) and the saved order PO-DEMO33 with its ✦ interpretation (scene 21, AI-16; the runner seeds the order). Earlier: the 22-row catalogue and the four calculators MA-11, MA-12, FA-9 and FA-10 (scenes 16-19), each opened from the catalogue link with a demo-AI interpretation; scene 19 also asserts the app-bar Ask AI button stays on one line (UI-16). The journal-entry and inventory-item interpretations (AI-14, AI-15) have no scene (they need a posted journal or stock; see the plan README).
// Earlier still: the 18-row catalogue (scene 01), FA-8 inventory costing (FAMA-20, scene 14) and MA-10 make or buy (FAMA-21, scene 15).
// Usage: node capture-v0.36.0.mjs <address> <outDir> <seedIdsFile>   (cwd = app worktree)
import { createRequire } from "node:module";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { watchDialogs } from "../../../../scripts/r3/dialogs.mjs";
import { guardedShot } from "./shoot-guard.mjs";
import { REVEAL_MARGIN, placementProblem } from "./screen.mjs";

// ERP_CAPTURE_FAKE_BROWSER (capture.selftest.mjs only, D1036 ①): a module path whose `chromium` replaces Playwright; ERP_CAPTURE_SCENES then limits the loop to the named scene functions. A real run sets neither.
const FAKE = process.env.ERP_CAPTURE_FAKE_BROWSER;
const { chromium } = FAKE ? await import(pathToFileURL(FAKE).href) : createRequire(join(process.cwd(), "package.json"))("playwright");
const [base, out, seedIdsFile] = process.argv.slice(2);
if (!base || !out || !seedIdsFile) throw new Error("usage: capture-v0.36.0.mjs <address> <outDir> <seedIdsFile>");
/** What seed-docs.mjs saved: day, journalId, orderId, quoteId, stockProduct, invoices (see that script). */
const seeded = JSON.parse(await readFile(seedIdsFile, "utf8"));
const CATALOGUE_ROWS = 29;
const WIDTH = 1440;

// Result cells bound by side (book / bank) and by row x column, never pooled: the adjusted-balance cell of each statement side.
const BOOK_ADJUSTED = ".bank-reconciliation-book tr.bank-reconciliation-adjusted td.num";
const BANK_ADJUSTED = ".bank-reconciliation-bank tr.bank-reconciliation-adjusted td.num";
// MA-8 table rows: 3 = cost of units completed, 5 = ending work in process; columns: 2 = weighted average, 3 = FIFO (completed cost is its details summary).
const MA8 = "table.process-costing-table tbody";
const MA8_WA_COMPLETED = `${MA8} tr:nth-child(3) td:nth-child(2)`;
const MA8_FIFO_COMPLETED = `${MA8} tr:nth-child(3) td:nth-child(3) summary`;
const MA8_WA_ENDING = `${MA8} tr:nth-child(5) td:nth-child(2)`;
const MA8_FIFO_ENDING = `${MA8} tr:nth-child(5) td:nth-child(3)`;
// FA-7: the required allowance (total row, 4th cell after the row header) and the adjustment figure (direction word + amount; the amount ends the text).
const FA7_REQUIRED = "table.bad-debt-losses tfoot tr.bad-debt-total td:nth-child(4)";
const FA7_ADJUSTMENT = ".bad-debt-adjustment .bad-debt-figure";
// MA-9: incremental profit (the only td.num of the total row), and the profit table's total row: cell 2 = reject, cell 3 = accept (cell 1 is the row header).
const MA9_INCREMENTAL_PROFIT = "table.special-order-incremental tr.special-order-total td.num";
const MA9_PROFIT_REJECT = "table.special-order-profit tr.special-order-total td:nth-child(2)";
const MA9_PROFIT_ACCEPT = "table.special-order-profit tr.special-order-total td:nth-child(3)";

// FA-8 comparison table: rows 1-3 = FIFO / monthly weighted average / moving average; td 4 = ending inventory, td 5 = gross profit (td 3, the cost of goods sold, carries a rank badge).
const FA8 = ".inventory-costing-comparison tbody";
const fa8Cell = (row, column) => `${FA8} tr:nth-child(${row}) td:nth-child(${column})`;
// MA-10: the relevant-cost total row, cell 2 = make, cell 3 = buy.
const MA10_MAKE = "table.make-or-buy-relevant tr.make-or-buy-total td:nth-child(2)";
const MA10_BUY = "table.make-or-buy-relevant tr.make-or-buy-total td:nth-child(3)";
// MA-11: the segment-margin row of the product table (the only keep-or-drop-total row), amount cell.
const MA11_SEGMENT = "table.keep-or-drop-product tr.keep-or-drop-total td.num";
// MA-12: the profit figure (the only div marked product-mix-total in the profit section).
const MA12_PROFIT = "section.product-mix-profit .product-mix-total dd.num";
// FA-10: the last row of the step table is the closing undistributed profit; its amount cell is the last td.num.
const FA10_ENDING = ".appropriation-steps tbody tr:last-child td.num:last-of-type";
const HEIGHT = 900;
const WAIT_MS = 30_000;
const COMBOS = [
  { lang: "zh", theme: "red" },
  { lang: "en", theme: "green" },
];
const L = {
  badge: { zh: "演示 AI", en: "Demo AI" },
  send: { zh: "生成演示", en: "Run demo" },
  generate: { zh: "一键生成教学样例公司", en: "Generate a teaching-sample company" },
  catalogue: { zh: "教材样例", en: "Textbook samples" },
  open: { zh: "打开", en: "Open" },
  sample5: { zh: "载入教学样例 MA-5", en: "Load teaching sample MA-5" },
  sample6: { zh: "载入教学样例 MA-6", en: "Load teaching sample MA-6" },
  explain5: { zh: "让 AI 解读这些差异", en: "Ask AI to interpret these variances" },
  explain6: { zh: "让 AI 解读这项投资", en: "Ask AI to interpret this investment" },
  explain: { zh: "讲解这个例子", en: "Explain this example" },
  supplement: { zh: "补充资料：将净利润调节为经营活动现金流量", en: "Supplementary note: reconciling net income to operating cash flow" },
  interpret: { zh: "AI 解读", en: "AI interpret" },
  interpretSend: { zh: "生成演示解读", en: "Run demo interpretation" },
  budgetTable: { zh: "弹性预算对比", en: "Flexible budget comparison" },
  overheadTable: { zh: "制造费用差异", en: "Overhead variances" },
  npv: { zh: "净现值", en: "Net present value" },
  ledgerNav: { zh: "总账报表", en: "Ledger reports" },
  period: { zh: "期间", en: "Period" },
  view: { zh: "报表", en: "Report" },
  stage: { zh: "试算阶段", en: "Trial stage" },
  candidate: { zh: "付款核销候选", en: "Payment candidate" },
  fill: { zh: "填入核销（不保存）", en: "Fill a settlement (not saved)" },
  sample7: { zh: "载入教学样例 MA-7", en: "Load teaching sample MA-7" },
  explain7: { zh: "让 AI 解读这组对照", en: "Ask AI to interpret this comparison" },
  solvency: { zh: "偿债能力", en: "Solvency" },
  profitability: { zh: "盈利能力", en: "Profitability" },
  fa6Results: { zh: "调节结果", en: "Reconciliation statement" },
  fa6Balanced: { zh: "已平衡", en: "Balanced" },
  explain6Bank: { zh: "让 AI 解读这张调节表", en: "Ask AI to interpret this reconciliation" },
  ma8Results: { zh: "两种方法对照", en: "Comparison of the two methods" },
  explain8: { zh: "让 AI 解读这张对照表", en: "Ask AI to interpret this comparison" },
  ratesTable: { zh: "作业分配率", en: "Activity rates" },
  unitCostTable: { zh: "两种方法的单位成本", en: "Unit cost by method" },
  fa7Results: { zh: "坏账准备与本期调整", en: "Allowance and this period's adjustment" },
  explain7Bad: { zh: "让 AI 解读坏账准备", en: "Ask AI to interpret this allowance" },
  ma9Results: { zh: "差量分析与决定", en: "Incremental analysis and decision" },
  explain9: { zh: "让 AI 解读这项决策", en: "Ask AI to interpret this decision" },
  fa8Results: { zh: "三种方法对照", en: "Three methods side by side" },
  explain8Inv: { zh: "让 AI 解读计价方法", en: "Ask AI to interpret these methods" },
  ma10Results: { zh: "相关成本与决定", en: "Relevant costs and decision" },
  explain10: { zh: "让 AI 解读这项决策", en: "Ask AI to interpret this decision" },
  ma11Results: { zh: "产品损益与决定", en: "Product profit and decision" },
  explain11: { zh: "让 AI 解读这项决策", en: "Ask AI to interpret this decision" },
  ma12Results: { zh: "排序、生产计划、利润与对照", en: "Ranking, production plan, profit and contrast" },
  explain12: { zh: "让 AI 解读产品组合", en: "Ask AI to interpret this product mix" },
  fa9Results: { zh: "逐项跌价准备与本期调整", en: "Write-down by item and this period's adjustment" },
  explain9Wd: { zh: "让 AI 解读存货跌价准备", en: "Ask AI to interpret this write-down" },
  fa10Results: { zh: "逐步分配", en: "Appropriation step by step" },
  explain10Pa: { zh: "让 AI 解读这次利润分配", en: "Ask AI to interpret this appropriation" },
  ma13Table: { zh: "现状、项目、接受后与变化", en: "The centre now, the project, after accepting it, and the change" },
  explain13: { zh: "让 AI 解读这次业绩评价", en: "Ask AI to explain this evaluation" },
  explainOrder: { zh: "AI 解读这张订单", en: "Interpret this order" },
  explainItem: { zh: "AI 解读这项存货", en: "Interpret this item" },
  explainQuote: { zh: "AI 解读这张报价", en: "Interpret this quote" },
  explainList: { zh: "AI 解读当前列表", en: "Interpret this list" },
  orderNotInvoiced: { zh: "尚未开票", en: "not invoiced yet" },
  explainFa11: { zh: "解读这笔所得税", en: "Explain this income tax" },
  fa11Results: { zh: "当期所得税、递延所得税与所得税费用", en: "Current tax, deferred tax and income tax expense" },
  explainMa15: { zh: "解读这组订单成本", en: "Explain these job costs" },
  ma15Results: { zh: "分批成本单", en: "Job cost sheets" },
  explainMa14: { zh: "让 AI 解读这次转移定价", en: "Ask AI to explain this transfer" },
  ma14Results: { zh: "三种转移价对照", en: "The three transfer prices compared" },
  ma14Range: { zh: "可接受的价格区间", en: "The acceptable price range" },
  orderList: { zh: "订单列表", en: "Orders" },
  quoteList: { zh: "报价列表", en: "Quotes" },
  invoiceLines: { zh: "发票行", en: "Invoice lines" },
  invoiceOpenItem: { zh: "未结项", en: "Open item" },
  explainInvoice: { zh: "AI 解读这张发票", en: "Interpret this invoice" },
  askAi: { zh: "问 AI", en: "Ask AI" },
  teachingSwitch: { zh: "显示教学说明", en: "Show teaching explanations" },
  explainFa12: { zh: "解读这笔投资", en: "Explain this investment" },
  fa12Roll: { zh: "账面价值滚动", en: "Carrying amount roll-forward" },
  explainFa13: { zh: "解读这张底稿", en: "Explain this worksheet" },
  fa13Methods: { zh: "成本法调整为权益法", en: "Cost method to equity method" },
  explainFa14: { zh: "解读这项租赁", en: "Explain this lease" },
  fa14Schedule: { zh: "租赁负债摊销表", en: "Lease liability schedule" },
  costNew: { zh: "新建过账", en: "New posting" },
  costSample: { zh: "填入教学样例 MA-15", en: "Fill in teaching sample MA-15" },
  costPreview: { zh: "预览", en: "Preview" },
  costPost: { zh: "过账", en: "Post" },
  costExplain: { zh: "解读", en: "Explain" },
  costLines: { zh: "凭证行", en: "Journal lines" },
  costReverse: { zh: "冲销", en: "Reverse" },
  costConfirmReverse: { zh: "确认冲销", en: "Confirm reversal" },
  costModule: { zh: "分批法", en: "Job order costing" },
  costPosted: { zh: "已过账", en: "Posted" },
  costReversed: { zh: "已冲销", en: "Reversed" },
};
const RATIO_LOADING = /正在读取|Reading the read-only|Loading|正在加载/u;
const MONTH = "2026-01"; // FA-1's month; the run-through records the value read from the page
// The dialog badge (tadj.* labels) mapped to the open-item status, and the demo answer's status sentence (demo-ai-trade-invoice.ts statusText) for each status; open covers due today, not yet due and overdue.
const INVOICE_STATUS = { 未结: "open", 已结清: "settled", 已取消: "cancelled", Open: "open", Settled: "settled", Cancelled: "cancelled" };
const INVOICE_STATUS_ANSWER = {
  zh: { settled: /已全部结清/u, cancelled: /已冲销 \/ 取消/u, open: /到期日 \d{4}-\d\d-\d\d，|已于 \d{4}-\d\d-\d\d 到期/u },
  en: { settled: /it is fully settled/u, cancelled: /reversed or cancelled/u, open: /it is due (?:today, |on )\d{4}-\d\d-\d\d|it fell due on/u },
};

const PAYMENT_PROMPT = { zh: "付款 50", en: "Pay 50" };
// Declared here, before the scenes run: top-level const is not hoisted (the v0.34.0 dry-run failed with a TDZ error on answerText).
const answerText = (page) => page.locator(".ai-interpret article.ai-result .ai-interpret-answer").first().innerText();
const WITHHELD = [seeded.orderId, seeded.quoteId, "PARTY"];
const rowCount = (page, selector) => page.locator(selector).count();

// GL-COST-01 (D1051): the six postable demo accounts prepare.mjs creates. The answer must not carry any of them (the scope sends no account codes).
const COST_ACCOUNTS = { workInProcess: "1510", finishedGoods: "1520", rawMaterials: "1530", costOfGoodsSold: "5200", labour: "2400", overhead: "5300" };
const costBatch = (tag) => `JOBCOST-${tag.toUpperCase()}`;

const log = [];
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const scenes = [catalogue, flexibleBudget, capitalBudgeting, fa4Indirect, paymentCandidate, teachingOff, focusAnswer, fa5Ratios, ma7ActivityCosting, fa6BankReconciliation, ma8ProcessCosting, fa7BadDebtAllowance, ma9SpecialOrder, fa8InventoryCosting, ma10MakeOrBuy, ma11KeepOrDrop, ma12ProductMix, fa9WriteDown, fa10Appropriation, ma13InvestmentCenter, orderInterpret, journalInterpret, inventoryInterpret, quoteInterpret, invoiceListInterpret, fa11DeferredTax, ma15JobCosting, ma14TransferPricing, orderListInterpret, quoteListInterpret, invoiceDetailInterpret, fa12EquityMethod, fa13Consolidation, fa14LeaseLiability, costingPreview, costingPostReverse];
  const only = FAKE ? (process.env.ERP_CAPTURE_SCENES ?? '').split(',').filter(Boolean) : [];
  for (const name of only) must(scenes.some((scene) => scene.name === name), `unknown scene ${name}`);
  for (const combo of COMBOS) {
    const tag = `${combo.lang}-${combo.theme}-${WIDTH}`;
    for (const scene of scenes) if (only.length === 0 || only.includes(scene.name)) await inPage(combo, tag, scene);
  }
} finally {
  await browser.close();
  await writeFile(join(out, "capture-log.json"), JSON.stringify({ log }, null, 2));
}
console.log(`capture done shots=${log.filter((entry) => entry.shot).length}`);

async function inPage(combo, tag, scene) {
  const context = await browser.newContext({ viewport: { width: WIDTH, height: HEIGHT } });
  try {
    await context.addInitScript(
      (value) => window.localStorage.setItem("erp.workspace.preferences.v1", value),
      JSON.stringify({ language: combo.lang, theme: combo.theme, teaching: true }),
    );
    const page = await context.newPage();
    const dialogs = watchDialogs(page);
    const pageErrors = [];
    try {
      page.setDefaultTimeout(WAIT_MS);
      page.on("pageerror", (error) => pageErrors.push(String(error)));
      await scene({ page, combo, tag });
      must(pageErrors.length === 0, `${tag} ${scene.name}: ${JSON.stringify(pageErrors)}`);
    } catch (error) {
      await page.screenshot({ path: join(out, `FAILED-${scene.name}-${tag}.png`) }).catch(() => {});
      throw error;
    } finally {
      dialogs.close();
    }
  } finally {
    await context.close();
  }
}

async function generate(page, combo) {
  await page.goto(`${base}/#/companies`);
  const button = page.getByRole("button", { name: L.generate[combo.lang] });
  await button.waitFor();
  await button.click();
  const table = page.getByRole("table", { name: L.catalogue[combo.lang] });
  await table.locator("tbody tr").first().waitFor();
  // The catalogue renders before the generated company exists; its links point at DEFAULT until the success status (listing MA-4) appears.
  await page.getByRole("status").filter({ hasText: /MA-4/u }).first().waitFor();
  return table;
}

/** Click a catalogue "open" link only once its href carries company= (the link renders before the host company loads and would land on DEFAULT). */
async function openSample(page, combo, id) {
  const link = page.getByRole("link", { name: `${L.open[combo.lang]} ${id}`, exact: true });
  await link.waitFor();
  const deadline = Date.now() + WAIT_MS;
  while (!/[?&]company=/u.test((await link.getAttribute("href")) ?? "")) {
    must(Date.now() < deadline, `${id} open link never got company= in its href`);
    await page.waitForTimeout(100);
  }
  await link.click();
}

async function catalogue({ page, combo, tag }) {
  const table = await generate(page, combo);
  const rows = await table.locator("tbody tr").count();
  log.push({ step: `${tag} catalogue rows`, rows });
  must(rows === CATALOGUE_ROWS, `${tag} catalogue rows ${rows}, expected ${CATALOGUE_ROWS}`);
  await page.getByRole("button", { name: new RegExp(L.explain[combo.lang], "u") }).first().click();
  await page.getByText(L.badge[combo.lang]).first().waitFor();
  // The catalogue is taller than the default viewport: this scene alone uses a taller viewport, sized to the measured table below.
  await page.setViewportSize({ width: WIDTH, height: 1500 });
  await table.scrollIntoViewIfNeeded();
  let box = await table.boundingBox();
  // If the table is still taller than 1,500 px, size the viewport to the measured height (zh keeps 1,500 when it fits), then assert in full.
  if (box && box.y + box.height > page.viewportSize().height) {
    await page.setViewportSize({ width: WIDTH, height: Math.ceil(box.y + box.height) + 60 });
    await table.scrollIntoViewIfNeeded();
    box = await table.boundingBox();
  }
  // D941a: the full-catalogue check runs inside the shoot hooks (after settling, before and after the capture), not only here.
  const complete = async () => {
    const now = await table.boundingBox();
    must(now && now.y >= 0 && now.y + now.height <= page.viewportSize().height, `${tag} catalogue outside the viewport: ${JSON.stringify(now)}`);
    must((await table.locator("tbody tr").count()) === CATALOGUE_ROWS, `${tag} catalogue is not ${CATALOGUE_ROWS} rows at the shot`);
  };
  await complete();
  await shoot(page, combo, `01-catalogue-${CATALOGUE_ROWS}-${tag}`, { keepScroll: true, check: complete });
}

async function flexibleBudget({ page, combo, tag }) {
  await page.goto(`${base}/#/management/flexible-budget`);
  const sample = page.getByRole("button", { name: L.sample5[combo.lang] });
  await sample.waitFor();
  await sample.click();
  await page.getByRole("table", { name: L.budgetTable[combo.lang] }).waitFor();
  await page.getByRole("table", { name: L.overheadTable[combo.lang] }).waitFor();
  await page.getByRole("button", { name: L.explain5[combo.lang] }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  await shoot(page, combo, `02-flexible-budget-${tag}`);
}

async function capitalBudgeting({ page, combo, tag }) {
  await page.goto(`${base}/#/management/capital-budgeting`);
  const sample = page.getByRole("button", { name: L.sample6[combo.lang] });
  await sample.waitFor();
  await sample.click();
  await page.getByText(L.npv[combo.lang]).first().waitFor();
  await page.getByRole("button", { name: L.explain6[combo.lang] }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  await shoot(page, combo, `03-capital-budgeting-${tag}`);
}

async function fa4Indirect({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "FA-4");
  await page.getByRole("link", { name: L.ledgerNav[combo.lang], exact: true }).click();
  for (const [label, value] of [
    [L.period[combo.lang], MONTH],
    [L.view[combo.lang], "cash-flow"],
    [L.stage[combo.lang], "adjusted"],
  ]) await page.getByLabel(label, { exact: true }).selectOption(value);
  // The supplementary note is the last table on the cash flow view; FA-4's operating cash flow is -500.00.
  const note = page.locator("table").filter({ hasText: /-500\.00|−500\.00/u }).last();
  await note.waitFor();
  await openInterpret(page, combo);
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  await page.getByText(L.supplement[combo.lang]).first().evaluate((el) => el.scrollIntoView({ block: "start" }));
  await shoot(page, combo, `04-fa4-indirect-${tag}`, { keepScroll: true });
}

async function paymentCandidate({ page, combo, tag }) {
  await page.goto(`${base}/#/`);
  await page.locator("header, main").first().waitFor();
  await page.keyboard.press("Control+k");
  await page.locator("dialog.ai-command").waitFor();
  await page.getByText(L.badge[combo.lang]).first().waitFor();
  await page.locator("dialog.ai-command label.ai-command-prompt input").fill(PAYMENT_PROMPT[combo.lang]);
  await page.getByRole("button", { name: L.send[combo.lang] }).click();
  await page.getByText(L.candidate[combo.lang]).first().waitFor();
  await shoot(page, combo, `05-payment-candidate-${tag}`);
  await page.getByRole("button", { name: L.fill[combo.lang] }).click();
  await page.waitForURL((url) => url.hash.includes("settlement"));
  log.push({ step: `${tag} fill`, hash: await page.evaluate(() => location.hash) });
}

async function teachingOff({ page, combo, tag }) {
  await page.goto(`${base}/#/management/flexible-budget`);
  const tips = page.locator("aside.teaching-tip");
  await tips.first().waitFor();
  const before = await tips.count();
  await page.getByRole("checkbox", { name: L.teachingSwitch[combo.lang] }).uncheck();
  await tips.first().waitFor({ state: "detached" });
  const after = await tips.count();
  log.push({ step: `${tag} teaching tips`, before, after });
  must(before > 0 && after === 0, `${tag} teaching tips before ${before} after ${after}`);
  await page.getByRole("button", { name: L.sample5[combo.lang] }).click();
  await page.getByRole("button", { name: L.explain5[combo.lang] }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  await shoot(page, combo, `06-teaching-off-${tag}`, { teaching: false });
}

// FOCUS-03 (#656): sending by keyboard ends with focus on the answer (the transient "Cancel" stop is
// too short to assert against the demo AI); the shot shows the focused answer and the demo-AI badge.
async function focusAnswer({ page, combo, tag }) {
  await page.goto(`${base}/#/management/flexible-budget`);
  const sample = page.getByRole("button", { name: L.sample5[combo.lang] });
  await sample.waitFor();
  await sample.click();
  await page.getByRole("table", { name: L.budgetTable[combo.lang] }).waitFor();
  await page.getByRole("button", { name: L.explain5[combo.lang] }).click();
  const send = page.getByRole("button", { name: L.interpretSend[combo.lang] });
  await send.waitFor();
  await send.focus();
  await page.keyboard.press("Enter");
  await waitAnswer(page, combo);
  const answer = page.locator(".ai-interpret article.ai-result");
  await answer.waitFor();
  const focused = await answer.evaluate((el) => el === document.activeElement);
  log.push({ step: `${tag} focus on answer`, focused });
  must(focused, `${tag} focus is not on the answer after a keyboard send`);
  await shoot(page, combo, `07-focus-answer-${tag}`);
}

// FA-5 (#664): the company page link opens the ratio view on the latest month; FA-2 has a February,
// so the period is set to 2026-01. FA-5 numbers: current ratio 34.94, debt ratio 2.86%, ROE 20.14%.
async function fa5Ratios({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "FA-5");
  await page.getByLabel(L.period[combo.lang], { exact: true }).selectOption(MONTH);
  await page.getByRole("table", { name: new RegExp(L.solvency[combo.lang], "u") }).first().waitFor();
  // The ratio tables render after the period change; wait for the numbers instead of reading the page once (en run 1 raced).
  await page.waitForFunction(() => /34\.94/u.test(document.querySelector("main")?.innerText ?? "") && /20\.14\s?%/u.test(document.querySelector("main")?.innerText ?? ""), null, { timeout: WAIT_MS });
  const text = await page.locator("main").innerText();
  must(/34\.94/u.test(text) && /20\.14\s?%/u.test(text), `${tag} FA-5 numbers not on the page`);
  await openInterpret(page, combo);
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  // The ratio view refetches after the interpretation lands (en formal run showed Loading... in main, D941a). The criterion is the
  // visible ratio tables themselves. `shoot` runs the hooks in order: settle (stable for HOLD_MS), check just before the capture,
  // capture, check again right after it; the shot is recorded only if all pass. This is the only FA-5 guard.
  await shoot(page, combo, `08-fa5-ratios-${tag}`, {
    settle: () => ratiosStable(page, combo),
    check: () => must_ratios(page, combo, `${tag} at the shot`),
  });
}

/** True only if the visible solvency table shows 34.94 in the current ratio row, the profitability table 20.14% in the ROE row, and main has no loading text. */
function ratiosShown(page, combo) {
  return page.evaluate(({ solvency, profitability, loading }) => {
    const visible = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden"; };
    const cell = (label, row) => {
      const table = [...document.querySelectorAll("main table")].find((t) => t.getAttribute("aria-label") === label);
      if (!table || !visible(table)) return "";
      const tr = table.querySelectorAll("tbody tr")[row];
      const td = tr?.querySelector("td:last-child");
      return td && visible(td) ? td.textContent.trim() : "";
    };
    const main = document.querySelector("main")?.innerText ?? "";
    return !new RegExp(loading, "u").test(main) && cell(solvency, 0) === "34.94" && /^20\.14\s?%$/u.test(cell(profitability, 3));
  }, { solvency: L.solvency[combo.lang], profitability: L.profitability[combo.lang], loading: RATIO_LOADING.source });
}

async function ratiosStable(page, combo) {
  const HOLD_MS = 2_000;
  const deadline = Date.now() + WAIT_MS;
  let since = null;
  while (Date.now() < deadline) {
    if (await ratiosShown(page, combo)) {
      since ??= Date.now();
      if (Date.now() - since >= HOLD_MS) return;
    } else since = null;
    await page.waitForTimeout(100);
  }
  throw new Error(`assertion failed: FA-5 ratio tables were not stable for ${HOLD_MS} ms within ${WAIT_MS} ms`);
}

async function must_ratios(page, combo, when) {
  must(await ratiosShown(page, combo), `FA-5 ratio tables not showing 34.94 / 20.14% ${when}`);
}

/** True only if every bound cell (one selector, one expected value) exists, lies fully inside the viewport, is the topmost element at its centre (the AI panel does not cover it) and shows its value. */
function resultCellsShown(page, { cells }) {
  return page.evaluate((bound) => bound.every(({ selector, expected }) => {
    const el = document.querySelector(selector);
    if (!el) return false;
    const r = el.getBoundingClientRect();
    if (!(r.width > 0 && r.height > 0 && r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth)) return false;
    if (getComputedStyle(el).visibility === "hidden") return false;
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    const text = el.textContent.trim();
    const matches = text === expected || (text.endsWith(expected) && !/[\d,.]/u.test(text.charAt(text.length - expected.length - 1)));
    return !!top && el.contains(top) && matches;
  }), cells);
}
/** Scene hooks for shoot: scroll the result into view, hold the condition for HOLD_MS (restart on any miss), then re-check right before and right after the capture. */
function resultCells(page, what, spec) {
  return {
    keepScroll: true,
    settle: async () => {
      const HOLD_MS = 2_000;
      const deadline = Date.now() + WAIT_MS;
      let since = null;
      while (Date.now() < deadline) {
        await page.evaluate((bound) => {
          const rects = bound.map(({ selector }) => document.querySelector(selector)?.getBoundingClientRect()).filter(Boolean);
          if (!rects.length) return;
          const top = Math.min(...rects.map((r) => r.top));
          const bottom = Math.max(...rects.map((r) => r.bottom));
          scrollBy(0, (top + bottom) / 2 - innerHeight / 2);
        }, spec.cells);
        if (await resultCellsShown(page, spec)) {
          since ??= Date.now();
          if (Date.now() - since >= HOLD_MS) return;
        } else since = null;
        await page.waitForTimeout(100);
      }
      throw new Error(`assertion failed: ${what} result cells not visible and unobstructed for ${HOLD_MS} ms within ${WAIT_MS} ms`);
    },
    check: async () => must(await resultCellsShown(page, spec), `${what} result cells not fully in the viewport and unobstructed at the shot`),
  };
}

// MA-7 (#665): the calculator sample. Activity rates 1,000.00 / 200.00 / 10.00; unit cost A 128.00 vs 150.00, B 360.00 vs 250.00.
async function ma7ActivityCosting({ page, combo, tag }) {
  await page.goto(`${base}/#/management/activity-costing`);
  const sample = page.getByRole("button", { name: L.sample7[combo.lang] });
  await sample.waitFor();
  await sample.click();
  await page.getByRole("table", { name: L.ratesTable[combo.lang] }).waitFor();
  await page.getByRole("table", { name: L.unitCostTable[combo.lang] }).waitFor();
  const text = await page.locator("main").innerText();
  must(/128\.00/u.test(text) && /360\.00/u.test(text), `${tag} MA-7 numbers not on the page`);
  await page.getByRole("button", { name: L.explain7[combo.lang] }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  await shoot(page, combo, `09-ma7-activity-costing-${tag}`);
}

// FA-6 (#670): opened from the catalogue link, which prefills the sample. Adjusted balance 62,000.00 on both sides, balanced.
async function fa6BankReconciliation({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "FA-6");
  await page.getByRole("heading", { name: L.fa6Results[combo.lang] }).waitFor();
  await page.getByText(L.fa6Balanced[combo.lang]).first().waitFor();
  const text = await page.locator("main").innerText();
  must(/62,000\.00/u.test(text) && /12,300\.00/u.test(text) && /8,000\.00/u.test(text), `${tag} FA-6 numbers not on the page`);
  await page.getByRole("button", { name: L.explain6Bank[combo.lang] }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  await shoot(page, combo, `10-fa6-bank-reconciliation-${tag}`, resultCells(page, `${tag} FA-6`, {
    cells: [{ selector: BOOK_ADJUSTED, expected: "62,000.00" }, { selector: BANK_ADJUSTED, expected: "62,000.00" }],
  }));
}

// MA-8 (#674): opened from the catalogue link. Weighted average unit cost 49.00, FIFO 51.00 per equivalent unit, 48.53 per completed unit.
async function ma8ProcessCosting({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "MA-8");
  await page.getByRole("table", { name: L.ma8Results[combo.lang] }).waitFor();
  const text = await page.locator("main").innerText();
  must(/49\.00/u.test(text) && /48\.53/u.test(text) && /44,100\.00/u.test(text) && /43,680\.00/u.test(text), `${tag} MA-8 numbers not on the page`);
  await page.getByRole("button", { name: L.explain8[combo.lang] }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  await shoot(page, combo, `11-ma8-process-costing-${tag}`, resultCells(page, `${tag} MA-8`, {
    cells: [{ selector: MA8_WA_COMPLETED, expected: "44,100.00" }, { selector: MA8_FIFO_COMPLETED, expected: "43,680.00" }, { selector: MA8_WA_ENDING, expected: "10,380.00" }, { selector: MA8_FIFO_ENDING, expected: "10,800.00" }],
  }));
}

// FA-7 (#680): opened from the catalogue link, which prefills the sample. Required allowance 10,205.78, provision 3,405.78 (existing 6,800.00).
async function fa7BadDebtAllowance({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "FA-7");
  await page.getByRole("heading", { name: L.fa7Results[combo.lang] }).waitFor();
  const text = await page.locator("main").innerText();
  must(/10,205\.78/u.test(text) && /3,405\.78/u.test(text) && /271,371\.87/u.test(text) && /281,577\.65/u.test(text), `${tag} FA-7 numbers not on the page`);
  await page.getByRole("button", { name: L.explain7Bad[combo.lang] }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  await shoot(page, combo, `12-fa7-bad-debt-allowance-${tag}`, resultCells(page, `${tag} FA-7`, {
    cells: [{ selector: FA7_REQUIRED, expected: "10,205.78" }, { selector: FA7_ADJUSTMENT, expected: "3,405.78" }],
  }));
}

// MA-9 (#686): opened from the catalogue link. Incremental profit -3,000.00 (U+2212 minus), reject; profit 420,000.00 without and 417,000.00 with the order.
async function ma9SpecialOrder({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "MA-9");
  await page.getByRole("heading", { name: L.ma9Results[combo.lang] }).waitFor();
  const text = await page.locator("main").innerText();
  must(/−3,000\.00/u.test(text) && /72,000\.00/u.test(text) && /221\.43/u.test(text) && /420,000\.00/u.test(text) && /417,000\.00/u.test(text), `${tag} MA-9 numbers not on the page`);
  await page.getByRole("button", { name: L.explain9[combo.lang] }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  await shoot(page, combo, `13-ma9-special-order-${tag}`, resultCells(page, `${tag} MA-9`, {
    cells: [{ selector: MA9_INCREMENTAL_PROFIT, expected: "−3,000.00" }, { selector: MA9_PROFIT_REJECT, expected: "420,000.00" }, { selector: MA9_PROFIT_ACCEPT, expected: "417,000.00" }],
  }));
}

// FA-8 (#694): opened from the catalogue link. Ending inventory 12,650.00 / 12,204.08 / 12,499.31 (FIFO / monthly weighted average / moving average); gross profit 13,150.00 / 12,704.08 / 12,999.31.
async function fa8InventoryCosting({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "FA-8");
  await page.getByRole("heading", { name: L.fa8Results[combo.lang] }).waitFor();
  const text = await page.locator("main").innerText();
  must(/39,350\.00/u.test(text) && /39,795\.92/u.test(text) && /39,500\.69/u.test(text) && /53\.06/u.test(text) && /52,000\.00/u.test(text), `${tag} FA-8 numbers not on the page`);
  await page.getByRole("button", { name: L.explain8Inv[combo.lang] }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  await shoot(page, combo, `14-fa8-inventory-costing-${tag}`, resultCells(page, `${tag} FA-8`, {
    cells: [
      { selector: fa8Cell(1, 4), expected: "12,650.00" }, { selector: fa8Cell(2, 4), expected: "12,204.08" }, { selector: fa8Cell(3, 4), expected: "12,499.31" },
      { selector: fa8Cell(1, 5), expected: "13,150.00" }, { selector: fa8Cell(2, 5), expected: "12,704.08" }, { selector: fa8Cell(3, 5), expected: "12,999.31" },
    ],
  }));
}

// MA-10 (#700): opened from the catalogue link. Relevant cost: make 878,500.00, buy 858,000.00; difference (buy - make) -20,500.00, buy; highest acceptable price 79.86; full unit cost 91.32.
async function ma10MakeOrBuy({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "MA-10");
  await page.getByRole("heading", { name: L.ma10Results[combo.lang] }).waitFor();
  const text = await page.locator("main").innerText();
  must(/[−-]20,500\.00/u.test(text) && /878,500\.00/u.test(text) && /858,000\.00/u.test(text) && /79\.86/u.test(text) && /91\.32/u.test(text), `${tag} MA-10 numbers not on the page`);
  await page.getByRole("button", { name: L.explain10[combo.lang] }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  await shoot(page, combo, `15-ma10-make-or-buy-${tag}`, resultCells(page, `${tag} MA-10`, {
    cells: [{ selector: MA10_MAKE, expected: "878,500.00" }, { selector: MA10_BUY, expected: "858,000.00" }],
  }));
}

// MA-11 (#725): opened from the catalogue link. Segment profit 50,562.50, operating profit -24,437.50, decision "keep".
async function ma11KeepOrDrop({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "MA-11");
  await page.getByRole("heading", { name: L.ma11Results[combo.lang] }).waitFor();
  const text = await page.locator("main").innerText();
  must(/50,562\.50/u.test(text) && /[−-]24,437\.50/u.test(text), `${tag} MA-11 numbers not on the page`);
  await page.getByRole("button", { name: L.explain11[combo.lang] }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  await shoot(page, combo, `16-ma11-keep-or-drop-${tag}`, resultCells(page, `${tag} MA-11`, {
    cells: [{ selector: MA11_SEGMENT, expected: "50,562.50" }],
  }));
}

// MA-12 (#731): opened from the catalogue link. Production C 500, A 240, B 0; contribution 22,000.00; profit 10,000.00; contrast profit 5,000.00, difference +5,000.00.
async function ma12ProductMix({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "MA-12");
  await page.getByRole("heading", { name: L.ma12Results[combo.lang] }).waitFor();
  const text = await page.locator("main").innerText();
  must(/22,000\.00/u.test(text) && /10,000\.00/u.test(text) && /5,000\.00/u.test(text), `${tag} MA-12 numbers not on the page`);
  await page.getByRole("button", { name: L.explain12[combo.lang] }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  await shoot(page, combo, `17-ma12-product-mix-${tag}`, resultCells(page, `${tag} MA-12`, {
    cells: [{ selector: MA12_PROFIT, expected: "10,000.00" }],
  }));
}

// FA-9 (#721): opened from the catalogue link. The page shows per-item net realisable values 57,000.00 / 28,163.55 / 25,900.00, the item provision due 7,836.45, the period charge 2,836.45 and the closing carrying value 101,163.55. The total net realisable value 111,063.55 is not shown on the page (dry run 2026-12-07 failed on asserting it).
// No result cell is bound here: the table's cell layout was not checked against a run, so the page text and the demo-AI badge are the only checks (a plan gap).
async function fa9WriteDown({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "FA-9");
  await page.getByRole("heading", { name: L.fa9Results[combo.lang] }).waitFor();
  const text = await page.locator("main").innerText();
  for (const shown of ["57,000.00", "28,163.55", "25,900.00", "7,836.45", "2,836.45", "101,163.55"]) must(text.includes(shown), `${tag} FA-9 ${shown} not on the page`);
  await page.getByRole("button", { name: L.explain9Wd[combo.lang] }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  await shoot(page, combo, `18-fa9-write-down-${tag}`);
}

// FA-10 (#733): opened from the catalogue link. Base 130,000.00, statutory 13,000.00, discretionary 6,500.00, dividends 60,000.00, closing undistributed profit 50,500.00.
// Also asserts UI-16 (#734): the app-bar "Ask AI" button is one line and the page does not overflow sideways.
async function fa10Appropriation({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "FA-10");
  await page.getByRole("heading", { name: L.fa10Results[combo.lang] }).waitFor();
  const text = await page.locator("main").innerText();
  must(/130,000\.00/u.test(text) && /13,000\.00/u.test(text) && /6,500\.00/u.test(text) && /50,500\.00/u.test(text), `${tag} FA-10 numbers not on the page`);
  await page.getByRole("button", { name: L.explain10Pa[combo.lang] }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  const cells = resultCells(page, `${tag} FA-10`, { cells: [{ selector: FA10_ENDING, expected: "50,500.00" }] });
  // UI-16 (D996): the app-bar "✦ Ask AI" button (.appbar .appbar-ai) keeps one line; text boxes of its visible nodes must share one horizontal band (as in packages/infra/test/support/appbar-fit.ts), and the page must not overflow sideways.
  const oneLine = async () => {
    const bar = await page.locator(".appbar .appbar-ai").evaluate((button) => {
      const span = button.querySelector("span");
      const hidden = span ? getComputedStyle(span).clipPath !== "none" : false;
      const boxes = [];
      for (const node of button.childNodes) {
        if (node === span && hidden) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        boxes.push(...[...range.getClientRects()].filter((rect) => rect.width > 0));
      }
      const top = Math.max(...boxes.map((rect) => rect.top));
      const bottom = Math.min(...boxes.map((rect) => rect.bottom));
      return {
        name: button.textContent.trim(),
        oneLine: boxes.length > 0 && top < bottom,
        hasSpan: !!span,
        hidden,
        spanRects: span ? span.getClientRects().length : 0,
        spanInside: span ? span.getBoundingClientRect().left >= button.getBoundingClientRect().left && span.getBoundingClientRect().right <= button.getBoundingClientRect().right : false,
        uncut: button.scrollWidth <= button.clientWidth,
        overflow: document.documentElement.scrollWidth > innerWidth,
      };
    });
    log.push({ step: `${tag} app bar`, bar });
    must(bar.name.includes(L.askAi[combo.lang]) && bar.oneLine && bar.hasSpan && !bar.hidden && bar.spanRects === 1 && bar.spanInside && bar.uncut && !bar.overflow, `${tag} app-bar Ask AI button wraps, is cut (the 1440 px bar shows the full text), or the page overflows: ${JSON.stringify(bar)}`);
  };  await shoot(page, combo, `19-fa10-appropriation-${tag}`, { ...cells, check: async () => { await cells.check(); await oneLine(); } });
}
async function openInterpret(page, combo) {
  await page.getByRole("button", { name: new RegExp(L.interpret[combo.lang], "u") }).first().click();
  await page.getByText(L.badge[combo.lang]).first().waitFor();
}

async function waitAnswer(page, combo) {
  await page.getByText(L.badge[combo.lang]).first().waitFor();
  await page.locator(".ai-interpret article.ai-result .ai-interpret-answer").waitFor();
}

/** Polls every 100 ms; the loading text must be absent on every poll for HOLD_MS (a loading state restarts the clock), else fail after WAIT_MS. */
async function noLoadingStable(page, name) {
  const HOLD_MS = 1_000;
  const deadline = Date.now() + WAIT_MS;
  let since = null;
  while (Date.now() < deadline) {
    if ((await page.getByText(/正在加载|Loading/u).count()) === 0) {
      since ??= Date.now();
      if (Date.now() - since >= HOLD_MS) return;
    } else since = null;
    await page.waitForTimeout(100);
  }
  throw new Error(`assertion failed: ${name}: loading state did not stay away for ${HOLD_MS} ms within ${WAIT_MS} ms`);
}

/** True if a demo-AI badge is fully inside the current viewport. */
function badgeInViewport(page, combo) {
  return page.getByText(L.badge[combo.lang]).evaluateAll(
    (els, size) =>
      els.some((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden" &&
          r.top >= 0 && r.left >= 0 && r.bottom <= size.h && r.right <= size.w;
      }),
    { w: WIDTH, h: page.viewportSize().height },
  );
}

/** Asserts width, the stored language, theme and teaching switch and a demo-AI badge inside the viewport, then shoots. */
async function shoot(page, combo, name, opts = {}) {
  const teaching = opts.teaching ?? true;
  if (!opts.keepScroll) await page.evaluate(() => window.scrollTo(0, 0));
  const state = await page.evaluate(() => ({
    width: window.innerWidth,
    prefs: JSON.parse(window.localStorage.getItem("erp.workspace.preferences.v1") ?? "{}"),
  }));
  must(state.width === WIDTH, `${name}: width ${state.width}`);
  must(state.prefs.language === combo.lang, `${name}: language pref ${state.prefs.language}`);
  must(state.prefs.theme === combo.theme, `${name}: theme pref ${state.prefs.theme}`);
  must(state.prefs.teaching === teaching, `${name}: teaching pref ${state.prefs.teaching}`);
  const badgeVisible = opts.noBadge ? false : await badgeInViewport(page, combo);
  if (!opts.noBadge) must(badgeVisible, `${name}: demo-AI badge not inside the viewport`);
  const noLoading = async (when) =>
    must((await page.getByText(/正在加载|Loading/u).count()) === 0, `${name}: loading state ${when}`);
  await guardedShot({
    settle: async () => {
      await noLoadingStable(page, name);
      await opts.settle?.();
    },
    check: async (when) => {
      await noLoading(when);
      if (!opts.noBadge) {
        const badgeNow = await badgeInViewport(page, combo);
        must(badgeNow, `${name}: demo-AI badge not inside the viewport ${when}`);
      }
      await opts.check?.();
    },
    capture: () => page.screenshot({ path: join(out, `${name}.png`), fullPage: false }),
    record: () => log.push({ shot: `${name}.png`, state, badgeVisible }),
  });
}

function must(condition, message) {
  if (!condition) throw new Error(`assertion failed: ${message}`);
}

// MA-13 (FAMA-26): opened from the catalogue link, which prefills the sample. The page shows ROI now 20.00 %, after accepting 19.54 % and residual income after 59,000.00 (as in the walkthrough test); the 19.54 form is matched with an optional space before the percent sign.
// No result cell is bound; the table is read by role and name, and the demo-AI answer is checked for the quoted ROI. The exact percent and ✦ label strings come from source, not a run (a plan gap).
async function ma13InvestmentCenter({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "MA-13");
  const table = page.getByRole("table", { name: L.ma13Table[combo.lang], exact: true });
  await table.waitFor();
  const text = await table.innerText();
  const figures = async () => {
    const shown = await table.innerText();
    must(/19\.54\s?%/u.test(shown) && shown.includes("59,000.00"), `${tag} MA-13 figures not in the table`);
    must(await table.isVisible(), `${tag} MA-13 table not visible`);
  };
  must(/19\.54\s?%/u.test(text) && text.includes("59,000.00"), `${tag} MA-13 figures not in the table`);
  await page.getByRole("button", { name: new RegExp(L.explain13[combo.lang], "u") }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  const answer = await page.locator(".ai-interpret article.ai-result .ai-interpret-answer").first().innerText();
  const quoted = async () => {
    await figures();
    const now = await page.locator(".ai-interpret article.ai-result .ai-interpret-answer").first().innerText();
    must(now.includes("19.54"), `${tag} MA-13 answer does not quote 19.54`);
  };
  must(answer.includes("19.54"), `${tag} MA-13 answer does not quote 19.54`);
  await shoot(page, combo, `20-ma13-investment-center-${tag}`, { check: quoted });
}

// The ✦ scenes below share one shape (D1022 ⑤): open the saved document by its address, run the demo interpretation, then assert both the answer and the interpreted object on screen, before and after the shot.

/** Clicks the ✦ opener, runs the demo interpretation and waits for the answer. */
async function askInterpretation(page, combo, opener) {
  const button = page.getByRole("button", { name: new RegExp(opener[combo.lang], "u") });
  await button.waitFor();
  await button.click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
}

/**
 * Fails unless the first match is visible, fully inside the viewport (and inside `within`, a scroll container, when given) and
 * not covered: the element at its centre point must be the element itself or one of its descendants.
 */
async function mustBeOnScreen(page, locator, what, within) {
  const target = locator.first();
  await target.waitFor({ state: "visible" });
  const box = await target.boundingBox();
  const problem = placementProblem(what, box, page.viewportSize(), within ? await within.boundingBox() : undefined);
  must(problem === null, problem);
  const uncovered = await target.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    const top = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
    return top !== null && element.contains(top);
  });
  must(uncovered, `${what} is covered by another element`);
}

/**
 * Scrolls the page (and every scroll container around the element) so the element's bottom edge sits REVEAL_MARGIN px above the
 * viewport bottom: the heading and figures above it come into view with it. The ✦ panel is position: fixed, so it stays on screen.
 * The scenes assert the result with mustBeOnScreen; nothing here loosens that check.
 */
async function revealBottom(page, locator) {
  await locator.last().waitFor({ state: "visible" });
  await locator.last().evaluate((element, margin) => {
    element.style.scrollMarginBottom = `${margin}px`;
    element.scrollIntoView({ block: "end", behavior: "instant" });
    element.style.scrollMarginBottom = "";
  }, REVEAL_MARGIN);
  await page.waitForTimeout(200);
}

/** Scrolls the element's top edge to REVEAL_MARGIN px below the viewport top, so the heading above it shows with it (the opened sample lands scrolled past it). mustBeOnScreen still decides. */
async function revealTop(page, locator) {
  await locator.first().waitFor({ state: "visible" });
  await locator.first().evaluate((element, margin) => {
    element.style.scrollMarginTop = `${margin}px`;
    element.scrollIntoView({ block: "start", behavior: "instant" });
    element.style.scrollMarginTop = "";
  }, REVEAL_MARGIN);
  await page.waitForTimeout(200);
}

/** Asserts the object anchor, the answer on screen and the answer checks, then shoots (keeping the revealed scroll position) with the same assertions in the guard hooks. */
async function shootInterpretation(page, combo, name, { anchor, checkAnswer }) {
  const check = async () => {
    await anchor();
    await mustBeOnScreen(page, page.locator(".ai-interpret article.ai-result .ai-interpret-answer"), `${name} interpretation answer`);
    const answer = await answerText(page);
    await checkAnswer(answer);
    for (const identifier of WITHHELD)
      must(!answer.includes(identifier), `${name}: the answer carries the withheld identifier ${identifier}`);
  };
  await check();
  log.push({ step: `${name} answer`, answer: await answerText(page) });
  await shoot(page, combo, name, { keepScroll: true, check });
}

// AI-16: the saved order (two AP lines, never invoiced) opened by its address. v0.33.0 shot an empty "New order" form on the left; here the order's own line table, named with its number, must be on screen with its two lines. The uninvoiced quantities 10 and 4 come from seed-docs.mjs.
async function orderInterpret({ page, combo, tag }) {
  await page.goto(`${base}/#/trade-orders?company=DEFAULT&order=${seeded.orderId}`);
  await askInterpretation(page, combo, L.explainOrder);
  await revealBottom(page, page.getByRole("table", { name: new RegExp(seeded.orderId, "u") }));
  const lines = combo.lang === "zh" ? [/第 1 行未开票 10(?:\.0+)?(?![\d.,])/u, /第 2 行未开票 4(?:\.0+)?(?![\d.,])/u] : [/[Ll]ine 1 has 10(?:\.0+)?(?![\d.,])/u, /[Ll]ine 2 has 4(?:\.0+)?(?![\d.,])/u];
  await shootInterpretation(page, combo, `21-order-interpret-${tag}`, {
    anchor: async () => {
      const table = page.getByRole("table", { name: new RegExp(seeded.orderId, "u") });
      const scroller = page.locator(".grid-wrap").filter({ has: table });
      // The whole header is at least 1040 px wide and cannot fit beside the 420 px drawer: check only the uninvoiced column (7th) header and cells.
      await mustBeOnScreen(page, table.locator("thead th").nth(6), `${tag} order line table uninvoiced header`, scroller);
      // tbody also holds the total row: judge the two business lines' uninvoiced cells, not the table's centre.
      const lineRows = table.locator("tbody tr:not(.tord-total)");
      must((await lineRows.count()) === 2, `${tag} order line table does not show the two lines`);
      for (const [index, quantity] of [[0, "10"], [1, "4"]]) {
        const cell = lineRows.nth(index).locator("td").nth(6);
        await mustBeOnScreen(page, cell, `${tag} order line ${index + 1} uninvoiced cell`, scroller);
        must(new RegExp(`^${quantity}(?:\\.0+)?$`, "u").test((await cell.innerText()).trim()), `${tag} order line ${index + 1} uninvoiced cell is not ${quantity}`);
      }
    },
    checkAnswer: (answer) => {
      must(answer.includes(L.orderNotInvoiced[combo.lang]), `${tag} order answer lacks the invoicing status`);
      must(lines.every((pattern) => pattern.test(answer)), `${tag} order answer lacks the 10 / 4 uninvoiced quantities: ${answer}`);
    },
  });
}

// AI-14: the posted purchase journal opened by id. The answer's line count must equal the rows of the journal's own line table, and the table must show the stock account.
async function journalInterpret({ page, combo, tag }) {
  await page.goto(`${base}/#/journals?company=DEFAULT&id=${seeded.journalId}`);
  const rows = ".jv-detail .jv-rows tbody tr";
  await page.locator(rows).first().waitFor();
  const lineCount = await rowCount(page, rows);
  await askInterpretation(page, combo, L.interpret);
  await revealBottom(page, page.locator(".jv-detail"));
  await shootInterpretation(page, combo, `22-journal-interpret-${tag}`, {
    anchor: async () => {
      await mustBeOnScreen(page, page.locator(".jv-detail h3"), `${tag} journal heading`);
      const table = page.locator(".jv-detail .jv-rows");
      await mustBeOnScreen(page, table, `${tag} journal line table`);
      must((await table.innerText()).includes(seeded.stockAccount), `${tag} journal lines do not show account ${seeded.stockAccount}`);
    },
    checkAnswer: (answer) => {
      const quoted = combo.lang === "zh" ? new RegExp(`${lineCount} 行分录`, "u") : new RegExp(`records ${lineCount} lines`, "u");
      must(quoted.test(answer), `${tag} journal answer does not quote the ${lineCount} lines of the table: ${answer}`);
    },
  });
}

// AI-15: the stock item's detail dialog opened by its address. The answer's movement count must equal the rows of the dialog's movement table.
async function inventoryInterpret({ page, combo, tag }) {
  await page.goto(`${base}/#/inventory?company=DEFAULT&product=${seeded.stockProduct}`);
  const dialog = page.getByRole("dialog", { name: new RegExp(seeded.stockProduct, "u") });
  const rows = dialog.locator("table[aria-labelledby='inv-movements-title'] tbody tr");
  await rows.first().waitFor();
  const movements = await rows.count();
  await askInterpretation(page, combo, L.explainItem);
  await revealBottom(page, rows);
  await shootInterpretation(page, combo, `23-inventory-interpret-${tag}`, {
    anchor: async () => {
      await mustBeOnScreen(page, dialog.locator("h3"), `${tag} inventory dialog title`);
      await mustBeOnScreen(page, rows, `${tag} inventory movement rows`);
      must((await rows.count()) === movements, `${tag} inventory movement rows changed`);
    },
    checkAnswer: (answer) => {
      const quoted = combo.lang === "zh" ? new RegExp(`共 ${movements} 笔收发`, "u") : new RegExp(`${movements} movements`, "u");
      must(quoted.test(answer), `${tag} inventory answer does not quote the ${movements} movements of the table: ${answer}`);
    },
  });
}

// AI-17: the saved sales quote opened by its address. The region is named with the quote number; the answer's line count must equal the rows of its line table, and its status sentence quotes the valid-until day the runner saved.
async function quoteInterpret({ page, combo, tag }) {
  await page.goto(`${base}/#/trade-quotes?company=DEFAULT&quote=${seeded.quoteId}`);
  const region = page.getByRole("region", { name: new RegExp(seeded.quoteId, "u") });
  const rows = region.locator("table tbody tr");
  await rows.first().waitFor();
  const lineCount = await rows.count();
  await askInterpretation(page, combo, L.explainQuote);
  await revealBottom(page, region);
  await shootInterpretation(page, combo, `24-quote-interpret-${tag}`, {
    anchor: async () => {
      await mustBeOnScreen(page, region, `${tag} quote region`);
      await mustBeOnScreen(page, rows, `${tag} quote lines`);
    },
    checkAnswer: (answer) => {
      const lines = combo.lang === "zh" ? new RegExp(`共 ${lineCount} 行`, "u") : new RegExp(`${lineCount} lines`, "u");
      const until = combo.lang === "zh" ? `有效期至 ${seeded.validUntil}` : `valid until ${seeded.validUntil}`;
      must(lines.test(answer), `${tag} quote answer does not quote the ${lineCount} lines of the table: ${answer}`);
      must(answer.includes(until), `${tag} quote answer lacks "${until}": ${answer}`);
    },
  });
}

// AI-18: the unfiltered invoice list. Each seeded invoice number must be a cell that is fully visible inside the list's own scroll area and not covered; the answer's invoice count must equal the number of invoice rows (virtual spacer rows have no opener button).
async function invoiceListInterpret({ page, combo, tag }) {
  await page.goto(`${base}/#/trade-invoices?company=DEFAULT`);
  const list = page.locator(".tinv-list-scroll");
  const openers = list.locator("tbody tr button");
  await openers.first().waitFor();
  await askInterpretation(page, combo, L.explainList);
  await revealBottom(page, list);
  await shootInterpretation(page, combo, `25-invoice-list-interpret-${tag}`, {
    anchor: async () => {
      await mustBeOnScreen(page, list, `${tag} invoice list area`);
      must((await openers.count()) === seeded.invoices.length, `${tag} invoice list does not show exactly ${seeded.invoices.length} invoices`);
      for (const number of seeded.invoices) {
        const cell = openers.filter({ hasText: new RegExp(`^\\s*${number}\\s*$`, "u") }).locator("xpath=ancestor::td[1]");
        must((await cell.count()) === 1, `${tag} invoice ${number} is not exactly one cell of the list`);
        await mustBeOnScreen(page, cell, `${tag} invoice ${number} cell`, await list.elementHandle());
      }
    },
    checkAnswer: (answer) => {
      const count = seeded.invoices.length;
      const quoted = combo.lang === "zh" ? new RegExp(`共 (?<![\\d.,])${count} 张发票`, "u") : new RegExp(`(?<![\\d.,])${count} invoices under the current filter`, "u");
      must(quoted.test(answer), `${tag} invoice list answer does not quote the ${count} invoices of the table: ${answer}`);
    },
  });
}

// The calculator scenes 26-28 share one shape: open the sample from the catalogue link, assert the result table on screen with its key figure, run the demo interpretation and assert the answer quotes the same figure (before and after the shot, in the guard hooks).
async function calculatorInterpret({ page, combo, tag }, { id, table, figure, explain, name, answerFigure, also }) {
  await generate(page, combo);
  await openSample(page, combo, id);
  const results = page.getByRole("table", { name: table[combo.lang], exact: true });
  await results.waitFor();
  const shown = async () => {
    await revealTop(page, results);
    await mustBeOnScreen(page, results, `${tag} ${id} result table`);
    must(figure.test(await results.innerText()), `${tag} ${id} key figure not in the result table`);
    await also(page, combo, tag);
  };
  await shown();
  await page.getByRole("button", { name: new RegExp(explain[combo.lang], "u") }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  const quoted = async () => {
    await shown();
    const now = await answerText(page);
    must(answerFigure.test(now), `${tag} ${id} answer does not quote the key figure: ${now}`);
  };
  await quoted();
  log.push({ step: `${tag} ${id} answer`, answer: await answerText(page) });
  await shoot(page, combo, `${name}-${tag}`, { check: quoted });
}

// FA-11 (FAMA-28): current tax 255,000.00 and deferred tax -2,500.00 give the expense 252,500.00; the answer quotes the unformatted strings of the context.
function fa11DeferredTax(args) {
  const journal = async (page, _combo, tag) => {
    const preview = page.locator('section[aria-labelledby="deferred-tax-journal"]');
    await mustBeOnScreen(page, preview.locator("table"), `${tag} FA-11 journal preview`);
    must((await preview.locator("tbody tr").count()) >= 2, `${tag} FA-11 journal preview has fewer than two lines`);
    must(/252,500\.00/u.test(await preview.innerText()), `${tag} FA-11 journal preview does not carry the expense 252,500.00`);
  };
  return calculatorInterpret(args, { id: "FA-11", table: L.fa11Results, figure: /252,500\.00/u, explain: L.explainFa11, name: "26-fa11-deferred-tax", answerFigure: /(?<![\d.,])252,?500(?:\.00)?(?![\d.,])/u, also: journal });
}

// MA-15 (FAMA-29): the sample under-applies 2,000.00 of overhead, which closes to cost of goods sold (adjusted 102,000.00). The table asserted is the job cost sheet; the difference section must be on screen as well. The answer figure is bound to the under-applied wording, so the tail of 102000.00 cannot match.
function ma15JobCosting(args) {
  const difference = async (page, combo, tag) => {
    const section = page.locator('section[aria-labelledby="job-costing-difference"]');
    await mustBeOnScreen(page, section, `${tag} MA-15 overhead difference`);
    const text = await section.innerText();
    must(/(少分配|Under-applied)/u.test(text) && /(?<![\d.,])2,000\.00(?![\d.,])/u.test(text), `${tag} MA-15 difference section does not show the under-applied 2,000.00: ${text}`);
  };
  const answerFigure = /少分配 (?<![\d.,])2,?000(?:\.00)? ?元|(?<![\d.,])2,?000(?:\.00)? is under-applied/u;
  return calculatorInterpret(args, { id: "MA-15", table: L.ma15Results, figure: /182,500\.00/u, explain: L.explainMa15, name: "27-ma15-job-costing", answerFigure, also: difference });
}
// MA-14 (FAMA-27): the acceptable range 38.00 to 50.00 must also be on screen (the D1028 gap), and the answer quotes both bounds.
async function ma14TransferPricing({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "MA-14");
  const compared = page.getByRole("table", { name: L.ma14Results[combo.lang], exact: true });
  const range = page.locator("section.transfer-range");
  // The comparison table scrolls inside its own .grid-wrap.scroll-hint (the product design); in English it is wider than the window, so the wrap is what must lie on screen, with its method column and first value column readable inside it.
  const wrap = compared.locator("xpath=ancestor::div[contains(concat(\" \", normalize-space(@class), \" \"), \" grid-wrap \")][1]");
  await compared.waitFor();
  const shown = async () => {
    await revealBottom(page, compared);
    await mustBeOnScreen(page, wrap, `${tag} MA-14 comparison table (scroll wrap)`);
    // A box that merely starts inside the wrap could be clipped to a sliver: the method heading and the first value column header must be fully readable inside the wrap (the wider columns scroll, as in scene 21).
    await mustBeOnScreen(page, compared.locator("thead th").nth(0), `${tag} MA-14 method column header`, wrap);
    await mustBeOnScreen(page, compared.locator("thead th").nth(1), `${tag} MA-14 first value column header`, wrap);
    await mustBeOnScreen(page, compared.locator("tbody tr").first().locator("th").first(), `${tag} MA-14 first method name`, wrap);
    await mustBeOnScreen(page, range, `${tag} MA-14 range`);
    const text = await range.innerText();
    must(text.includes("38.00") && text.includes("50.00"), `${tag} MA-14 range does not show 38.00 and 50.00`);
  };
  await shown();
  await page.getByRole("button", { name: new RegExp(L.explainMa14[combo.lang], "u") }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  const quoted = async () => {
    await shown();
    const now = await answerText(page);
    must(/38\.00/u.test(now) && /50\.00/u.test(now), `${tag} MA-14 answer does not quote the range: ${now}`);
  };
  await quoted();
  log.push({ step: `${tag} MA-14 answer`, answer: await answerText(page) });
  await shoot(page, combo, `28-ma14-transfer-pricing-${tag}`, { check: quoted });
  // 回顾 A4 (wide table): where the comparison is wider than its wrap (en), scroll only the wrap to its end and shoot again, with the last column header fully inside the wrap. The viewport and the assertions above stay as they are.
  const overflows = await wrap.evaluate((element) => element.scrollWidth > element.clientWidth);
  if (overflows) {
    await wrap.evaluate((element) => {
      element.scrollLeft = element.scrollWidth;
    });
    await page.waitForTimeout(200);
    const atEnd = async () => {
      await mustBeOnScreen(page, compared.locator("thead th").last(), `${tag} MA-14 last column header (scrolled)`, wrap);
      await mustBeOnScreen(page, range, `${tag} MA-14 range (scrolled)`);
    };
    await atEnd();
    await shoot(page, combo, `28-ma14-transfer-pricing-${tag}-scrolled`, { keepScroll: true, check: atEnd });
  }
}

/** The data rows of a list table: the ones with a row-opening cell link (no total, no spacer rows). */
function listRows(page, name) {
  return page.getByRole("table", { name, exact: true }).locator("tbody tr").filter({ has: page.locator("button.cell-link") });
}

// AI-19 (D1026): the unfiltered order list. The answer's order count must equal the rows of the list table.
async function orderListInterpret({ page, combo, tag }) {
  await page.goto(`${base}/#/trade-orders?company=DEFAULT`);
  const name = L.orderList[combo.lang];
  const rows = listRows(page, name);
  await rows.first().waitFor();
  const count = await rows.count();
  await askInterpretation(page, combo, L.explainList);
  await revealBottom(page, page.getByRole("table", { name, exact: true }));
  await shootInterpretation(page, combo, `29-order-list-interpret-${tag}`, {
    anchor: async () => {
      await mustBeOnScreen(page, page.getByRole("table", { name, exact: true }).locator("thead"), `${tag} order list header`);
      must((await rows.count()) === count, `${tag} order list rows changed`);
    },
    checkAnswer: (answer) => {
      const quoted = combo.lang === "zh" ? new RegExp(`共 (?<![\\d.,])${count} 张订单，按方向`, "u") : new RegExp(`(?<![\\d.,])${count} orders? under the current filter`, "u");
      must(quoted.test(answer), `${tag} order list answer does not quote the ${count} orders of the table: ${answer}`);
    },
  });
}

// AI-20 (D1032): the quote list. The answer's quote count must equal the rows of the list table.
async function quoteListInterpret({ page, combo, tag }) {
  await page.goto(`${base}/#/trade-quotes?company=DEFAULT`);
  const name = L.quoteList[combo.lang];
  const rows = listRows(page, name);
  await rows.first().waitFor();
  const count = await rows.count();
  await askInterpretation(page, combo, L.explainList);
  await revealBottom(page, page.getByRole("table", { name, exact: true }));
  await shootInterpretation(page, combo, `30-quote-list-interpret-${tag}`, {
    anchor: async () => {
      await mustBeOnScreen(page, page.getByRole("table", { name, exact: true }).locator("thead"), `${tag} quote list header`);
      must((await rows.count()) === count, `${tag} quote list rows changed`);
    },
    checkAnswer: (answer) => {
      const quoted = combo.lang === "zh" ? new RegExp(`共 (?<![\\d.,])${count} 张报价，按币种`, "u") : new RegExp(`\\(statuses are dated by it\\), (?<![\\d.,])${count} quotes? by currency`, "u");
      must(quoted.test(answer), `${tag} quote list answer does not quote the ${count} quotes of the table: ${answer}`);
    },
  });
}

// AI-21 (D1038): the first seeded invoice's detail dialog, opened from the list. The answer states the line count; the invoice number is withheld from the request, so it must not appear in the answer. After the shot, Esc must close only the ✦ panel, not the dialog.
async function invoiceDetailInterpret({ page, combo, tag }) {
  const number = seeded.invoices[0];
  await page.goto(`${base}/#/trade-invoices?company=DEFAULT`);
  const list = page.locator(".tinv-list-scroll");
  const opener = list.locator("tbody tr button").filter({ hasText: new RegExp(`^\\s*${number}\\s*$`, "u") });
  await opener.waitFor();
  await opener.click();
  const dialog = page.getByRole("dialog", { name: new RegExp(number, "u") });
  await dialog.waitFor();
  await askInterpretation(page, combo, L.explainInvoice);
  const lines = dialog.getByRole("table", { name: L.invoiceLines[combo.lang], exact: true });
  const anchor = async () => {
    await mustBeOnScreen(page, dialog.locator("h3"), `${tag} invoice detail title`);
    must((await dialog.locator("h3").first().innerText()).includes(number), `${tag} invoice detail is not ${number}`);
    await mustBeOnScreen(page, lines, `${tag} invoice detail lines table`);
  };
  await shootInterpretation(page, combo, `31-invoice-detail-interpret-${tag}`, {
    anchor,
    checkAnswer: async (answer) => {
      const stated = (combo.lang === "zh" ? /共 (\d+) 行：/u : /(?<![\d.,])(\d+) lines?:/u).exec(answer);
      must(stated !== null, `${tag} invoice detail answer does not state its lines: ${answer}`);
      const shown = await lines.locator("tbody tr").count();
      must(Number(stated[1]) === shown, `${tag} invoice detail answer states ${stated[1]} lines, the detail shows ${shown}`);
      const side = number.startsWith("AR") ? { zh: "销售", en: "sales" } : { zh: "采购", en: "purchase" };
      const expected = combo.lang === "zh" ? `这张${side.zh}发票` : `This ${side.en} invoice`;
      must(answer.includes(expected), `${tag} invoice detail answer is not about a ${side[combo.lang]} invoice like ${number}: ${answer}`);
      must(!answer.includes(number), `${tag} invoice detail answer carries the invoice number ${number}`);
      // The real badge reads "<glyph>\n<word>" (the glyph keeps the status readable without colour); the word is the last token.
      const badge = (await dialog.locator(`section[aria-label="${L.invoiceOpenItem[combo.lang]}"] dd`).first().innerText()).trim().split(/\s+/u).pop();
      const status = INVOICE_STATUS[badge];
      must(status !== undefined, `${tag} invoice detail status badge "${badge}" is not a known status`);
      const wording = INVOICE_STATUS_ANSWER[combo.lang];
      const named = Object.keys(wording).filter((key) => wording[key].test(answer));
      must(named.length === 1 && named[0] === status, `${tag} invoice detail shows status ${status} but the answer states ${named.join("/") || "none"}: ${answer}`);
    },
  });  await page.keyboard.press("Escape");
  await page.locator(".ai-interpret article.ai-result").waitFor({ state: "detached" });
  must(await dialog.isVisible(), `${tag} Esc closed the invoice dialog, not only the ✦ panel`);
}

/** A journal preview section: its table on screen with at least two lines, carrying the given figure. */
function journalSection(id, label, figure, { tall = false } = {}) {
  return async (page, _combo, tag) => {
    const section = page.locator(`section[aria-labelledby="${id}"]`);
    if (tall) {
      // Six entries are taller than the 900 px viewport: like the catalogue, this scene (its own browser context) sizes the viewport to the measured section.
      const height = (await section.boundingBox()).height;
      await page.setViewportSize({ width: WIDTH, height: Math.max(HEIGHT, Math.ceil(height) + 2 * REVEAL_MARGIN + 60) });
      await revealTop(page, section);
    } else await revealBottom(page, section);
    await mustBeOnScreen(page, section.locator("table"), `${tag} ${label} journal preview`);
    must((await section.locator("tbody tr").count()) >= 2, `${tag} ${label} journal preview has fewer than two lines`);
    must(figure.test(await section.innerText()), `${tag} ${label} journal preview does not carry ${figure}`);
  };
}

// FA-12 (FAMA-30, shipped in v0.35.0, Demo deferred by D1045): the investment carrying amount rolls forward to 4,110,000.00 and the answer quotes it unformatted.
function fa12EquityMethod(args) {
  return calculatorInterpret(args, { id: "FA-12", table: L.fa12Roll, figure: /4,110,000\.00/u, explain: L.explainFa12, name: "32-fa12-equity-method", answerFigure: /(?<![\d.,])4,?110,?000(?:\.00)?(?!\d|[.,]\d)/u, also: journalSection("equity-method-journal", "FA-12", /4,110,000\.00|3,600,000\.00|600,000\.00/u) });
}

// FA-13 (FAMA-31): the worksheet moves the parent's cost method to the equity method; the consolidated net income 4,380,000.00 sits in the income section and the answer quotes it.
function fa13Consolidation(args) {
  const income = async (page, _combo, tag) => {
    const section = page.locator('section[aria-labelledby="consolidation-income"]');
    await revealTop(page, section);
    await mustBeOnScreen(page, section, `${tag} FA-13 consolidated income section`);
    must(/4,380,000\.00/u.test(await section.innerText()), `${tag} FA-13 income section does not show the consolidated net income 4,380,000.00`);
    await journalSection("consolidation-journal", "FA-13", /\d,\d{3}(?:,\d{3})*\.\d\d/u, { tall: true })(page, _combo, tag);
    must((await page.locator('section[aria-labelledby="consolidation-journal"] tbody').count()) === 6, `${tag} FA-13 journal preview does not show all six entries`);
  };
  return calculatorInterpret(args, { id: "FA-13", table: L.fa13Methods, figure: /\d,\d{3}(?:,\d{3})*\.\d\d/u, explain: L.explainFa13, name: "33-fa13-consolidation", answerFigure: /(?<![\d.,])4,?380,?000(?:\.00)?(?!\d|[.,]\d)/u, also: income });
}

// FA-14 (FAMA-32): the lease liability 432,947.67 opens the schedule; the answer quotes it unformatted.
function fa14LeaseLiability(args) {
  return calculatorInterpret(args, { id: "FA-14", table: L.fa14Schedule, figure: /432,947\.67/u, explain: L.explainFa14, name: "34-fa14-lease-liability", answerFigure: /(?<![\d.,])432,?947(?:\.67)?(?!\d|[.,]\d)/u, also: journalSection("lease-liability-journal", "FA-14", /432,947\.67|442,947\.67/u) });
}

/** Opens "New posting", fills in the MA-15 sample, a batch number of this run, the date and the six accounts, then previews. */
async function fillAndPreview(page, combo, tag) {
  await page.goto(`${base}/#/costing-postings/new?company=DEFAULT`);
  const form = page.locator(`section[aria-label="${L.costNew[combo.lang]}"]`);
  await form.waitFor();
  await form.getByRole("button", { name: L.costSample[combo.lang] }).click();
  await form.locator("#costing-sourceRef").fill(costBatch(tag));
  await form.locator("#costing-accountingDate").fill(seeded.day);
  for (const [role, code] of Object.entries(COST_ACCOUNTS)) await form.locator(`#costing-account-${role}`).selectOption(code);
  await form.getByRole("button", { name: L.costPreview[combo.lang], exact: true }).click();
  const preview = page.locator("section.costing-preview");
  await preview.getByRole("table", { name: L.costLines[combo.lang], exact: true }).waitFor();
  return preview;
}

// Scene 35: the preview of the cost transfer. The lines (at least three, with the 2,000.00 under-applied overhead on cost of goods sold) are on screen; the answer quotes the under-applied figure and carries none of the six account codes.
async function costingPreview({ page, combo, tag }) {
  const preview = await fillAndPreview(page, combo, tag);
  const lines = preview.getByRole("table", { name: L.costLines[combo.lang], exact: true });
  const shown = async () => {
    await revealBottom(page, lines);
    await mustBeOnScreen(page, lines, `${tag} cost posting preview lines`);
    must((await lines.locator("tbody tr").count()) >= 3, `${tag} cost posting preview has fewer than three lines`);
    must(/(?<![\d.,])2,000\.00(?![\d.,])/u.test(await lines.innerText()), `${tag} cost posting preview does not carry the under-applied 2,000.00`);
  };
  await shown();
  await preview.getByRole("button", { name: combo.lang === "zh" ? /^✦ 解读$/u : /^✦ Explain$/u }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  const answerFigure = /少分配 ?(?<![\d.,])2,?000(?:\.00)? ?元|under-applied (?<![\d.,])2,?000(?:\.00)?(?!\d|[.,]\d) is debited/u;
  const quoted = async () => {
    await shown();
    const now = await answerText(page);
    must(answerFigure.test(now), `${tag} cost posting answer does not quote the under-applied figure: ${now}`);
    for (const code of Object.values(COST_ACCOUNTS)) must(!now.includes(code), `${tag} cost posting answer carries the account code ${code}`);
  };
  await quoted();
  log.push({ step: `${tag} cost posting answer`, answer: await answerText(page) });
  await shoot(page, combo, `35-costing-preview-${tag}`, { check: quoted });
}

// Scene 36: post the previewed batch (the detail shows Posted and the posting journal), reverse it through the dialog (preview, then confirm) and shoot the detail: Reversed with both journals. The batch number is per run, so the two combinations do not collide.
async function costingPostReverse({ page, combo, tag }) {
  await fillAndPreview(page, combo, tag);
  await page.getByRole("button", { name: L.costPost[combo.lang], exact: true }).click();
  const heading = page.getByRole("heading", { name: new RegExp(costBatch(tag), "u") });
  await heading.waitFor();
  await page.getByText(L.costPosted[combo.lang], { exact: false }).first().waitFor();
  const journals = page.locator('section[aria-labelledby="costing-journals"]');
  must((await journals.locator("dd a").count()) === 1, `${tag} the posted run does not show exactly the posting journal`);
  const runUrl = page.url();
  const journalHref = await journals.locator("dd a").first().getAttribute("href");
  await page.goto(`${base}/#/costing-postings?company=DEFAULT`);
  const row = page.getByRole("row").filter({ hasText: costBatch(tag) });
  await row.waitFor();
  must(await row.getByText(L.costPosted[combo.lang], { exact: false }).count() >= 1, `${tag} the run list does not show ${costBatch(tag)} as posted`);
  must(await row.getByRole("cell", { name: L.costModule[combo.lang], exact: true }).count() === 1, `${tag} the run list row of ${costBatch(tag)} does not carry the module ${L.costModule[combo.lang]}`);
  await page.goto(new URL(journalHref, runUrl).href);
  await page.getByText(costBatch(tag), { exact: false }).first().waitFor();
  const body = await page.locator("div.body").innerText();
  must(/(?:来源模块|Source module): JOBCOST/u.test(body), `${tag} the posted journal does not show the source module JOBCOST: ${body}`);
  must(body.includes(costBatch(tag)), `${tag} the posted journal memo does not carry the batch number ${costBatch(tag)}`);
  await page.goto(runUrl);
  await heading.waitFor();
  const detail = page.locator('section[aria-labelledby="costing-run"]');
  must((await detail.innerText()).includes(costBatch(tag)), `${tag} the run detail does not carry the batch number ${costBatch(tag)}`);
  await page.getByRole("button", { name: L.costReverse[combo.lang], exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.waitFor();
  await dialog.getByRole("button", { name: L.costPreview[combo.lang], exact: true }).click();
  await dialog.getByRole("table", { name: L.costLines[combo.lang], exact: true }).waitFor();
  await dialog.getByRole("button", { name: L.costConfirmReverse[combo.lang], exact: true }).click();
  await dialog.waitFor({ state: "detached" });
  await page.getByText(L.costReversed[combo.lang], { exact: false }).first().waitFor();
  const final = async () => {
    await revealTop(page, heading);
    await mustBeOnScreen(page, heading, `${tag} cost posting run heading`);
    must((await journals.locator("dd a").count()) === 2, `${tag} the reversed run does not show both journals`);
    await mustBeOnScreen(page, journals, `${tag} cost posting journals`);
    await mustBeOnScreen(page, detail.getByText(L.costReversed[combo.lang], { exact: false }), `${tag} cost posting status Reversed`);
  };
  await final();
  // The run detail has no AI surface (only the preview page carries ✦ Explain), so this shot alone is taken without the demo-AI badge; the other checks stay.
  await shoot(page, combo, `36-costing-post-reverse-${tag}`, { keepScroll: true, noBadge: true, check: final });
}
