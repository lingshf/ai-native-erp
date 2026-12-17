// v0.47.0 Demo capture (release docs, not product or CI code). Derived from the v0.34.0 script (D941/D941a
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
// v0.47.0 scenes 103-110 (the 60-row catalogue grouped by FA / MA and chapter, UI-20; scene 01 counts sample rows only): FA-31 non-monetary exchange (103, 103b stale), FA-32 FX statement translation (104, 104b), FA-33 held for sale (105, 105b), MA-27 financial leverage (106, 106b), UI-18 step 3 blocked ✦ on FA-14 and FA-10 (107, 107b) and step 4 on FA-11 with a negative taxable income and FA-7 (108, 108b), UI-19 company A -> B -> A keeps the ✦ closed (109) and UI-20 the grouped catalogue (110). Selectors come from packages/web/src and are proven only by the gate-2 real-browser rehearsal (D1036 ①).
// v0.45.0 scenes 97-102 (S69, D1237): the 56-row catalogue (scene 01, MA-25 and MA-26 joined; CATALOGUE_ROWS), FA-30 debt restructuring (97, 98, 98b, 99), UI-18 blocked ✦ on FA-20, FA-8, FA-9 (100, 100b, 100c) and on the seven finance pages FA-15..FA-19, FA-12, FA-13 (100d-100j), MA-25 credit policy with the stale hint (101, 101b) and MA-26 optimal cash balance with the stale hint (102, 102b).
// v0.44.0 scenes 90-95 (S66): FG32-B accruals (paired, year end, close block) and the ✦ entries; see the block before main() is called at the end of the file.
// v0.44.0 scenes (S65): the 51-row catalogue (scene 01, FA-27, FA-28 and MA-23 joined; CATALOGUE_ROWS), FA-27 investment property with the stale hint (76, 76b) and m beyond the useful life (77), FA-28 asset group impairment (78), MA-23 cost of capital with g changed (79, 79b), FG-27 cash forecast in three cases (80 base, 81 a gap with ✦, 82 overdue left out) and FG-26 bank statements: register and import (83), import errors (84), auto and manual matching (85), adjustments, correction and the reconciliation (86), complete, April and reopen (87), the refusal to complete and the reversal preview (88) and the ✦ on the statement (89). Scenes 85-89 start from per-company seeds (seed-s65.mjs, written into the seed ids). Pages without a ✦ (register, import, a dialog, a voided statement) shoot with noBadge and the reason in the log. Evidence keeps no absolute path (placeholders <app>, <tool>, <evidence>, %TEMP%) and each shot records its SHA-256.
// v0.42.0 scenes: the 48-row catalogue (scene 01, MA-22 and FA-26 joined; CATALOGUE_ROWS), MA-22 sales mix (71), its stale hint after F changes (71b), W <= 0 without break-even numbers (72), FA-26 government grant (73), its widest case with 50 rows (74) and FA-11's per-side direction wording (75); scene 66b now asserts the points table and the forecast field on screen (DEMO41-66B, TEMPLATE 27(c)).
// v0.41.0 scenes: the 46-row catalogue (scene 01, MA-21 joined; CATALOGUE_ROWS), MA-21 high-low method with the stale hint (66 and 66b), its tie case (67), the /trade payment-terms row ✦ (68), the open panel blocking the other row and Esc returning focus (69) and FA-8's English answer within the D990 limit (70). Selectors come from source and are proven only by the gate-2 real-browser rehearsal (D1036 ①).
// v0.40.0 scenes: the 45-row catalogue (scene 01, FA-23, MA-19, FA-24, MA-20 and FA-25 joined; CATALOGUE_ROWS), FA-23 earnings per share with the stale hint (59 and 59b), MA-19 cash budget (60), FA-24 provisions (61), MA-20 economic order quantity (62), FA-25 borrowing costs (63), then two spot checks: FA-9's netOffset (64, the totals need no adjustment but each item has an entry, the answer no longer says nothing is adjusted) and MA-19 without any borrowing (65). Scenes 01-58 as in v0.39.0. Selectors for 59-65 come from source and are proven only by the gate-2 real-browser rehearsal (D1036 ①).
// v0.39.0 scenes: the 40-row catalogue (scene 01, MA-17, FA-22 and MA-18 joined; CATALOGUE_ROWS), MA-17 support department allocation with the reordered step-down and the stale hint (55 and 55b), the AI-29 ✦ on the dimension definitions page (56), FA-22 intangible assets with the impairment-without-asset refusal (57 and 57b) and MA-18 joint product further-processing decisions (58). seed-docs.mjs seeds two dimension definitions (DEPT, COST) over HTTP. Selectors for 55-58 come from source and are proven only by the gate-2 real-browser rehearsal (D1036 ①).
// v0.38.0 scenes: the 37-row catalogue (scene 01, MA-16 and FA-21 joined; CATALOGUE_ROWS), MA-16 variable costing (49), FA-20 units of production with the result-changed hint after switching back (50 and 50b), FA-21 revenue recognition (51), then the ✦ on the accounting event detail (52, AI-26), the exchange-rate version table (53, AI-28) and the chart of accounts (54, AI-27). seed-docs.mjs seeds the event and the two JPY rate versions over HTTP. Selectors for 49-54 come from source and are proven only by the gate-2 real-browser rehearsal (D1036 ①).
// v0.37.0 scenes: the 35-row catalogue (scene 01, FA-15..FA-20 joined; CATALOGUE_ROWS), scene 36 now shows a real ✦ (AI-22: "✦ 解读这次结转" on the run detail, no noBadge exemption), FA-15 debt investment (37), FA-16 FVOCI debt investment (38), FA-17 fair-value investment (39), FA-18 expected credit loss (40), FA-19 convertible bond (41), FA-20 depreciation (42), process costing posting with its GL check tables (43, GL-COST-02/04), activity costing posting (44, GL-COST-03) and the job costing GL check tables (45, GL-COST-05), then the ✦ on the settlement preview (46, AI-23), the adjustment preview (47, AI-24) and the ledger account (48, AI-25). Scenes 43 and 44 post through the UI to the temporary account only; seed-docs.mjs posts the extra invoices 46-48 read. Selectors come from source and are proven only by the real-browser rehearsal (D1036 ①).
// v0.36.0 scenes (S49): the 29-row catalogue (scene 01, FA-13 and FA-14 joined; CATALOGUE_ROWS), FA-12 equity method (32), FA-13 consolidation elimination (33), FA-14 lease liability (34), GL-COST-01 cost posting preview with ✦ (35) and post then reverse (36, writes through the UI to the temporary account only; prepare.mjs creates its six accounts), and the 回顾 A4 scrolled re-shoot of scene 28 (English, wide table: only the .grid-wrap scrolls, the last column header must be inside it). Selectors for 32-36 come from source and are proven only by the real-browser rehearsal (D1036 ①).
// v0.35.0 scenes (S48): the 27-row catalogue (scene 01, FA-11, MA-15 and FA-12 joined; asserted in the three places of that scene), FA-11 deferred tax (26), MA-15 job order costing (27), MA-14 transfer pricing (28, the D1028 gap), the AI-19 order-list ✦ (29, the D1030 gap), the AI-20 quote-list ✦ (30) and the AI-21 invoice-detail ✦ (31; Esc closes only the ✦ panel). Scenes 21-25 as in v0.34.0. Selectors for 26-31 come from source and are proven only by the real-browser rehearsal (D1036 ①).
// v0.33.0 scenes: the 23-row catalogue (scene 01), MA-13 investment centre performance (scene 20, opened from the catalogue link, ✦ quoting ROI and residual income) and the saved order PO-DEMO33 with its ✦ interpretation (scene 21, AI-16; the runner seeds the order). Earlier: the 22-row catalogue and the four calculators MA-11, MA-12, FA-9 and FA-10 (scenes 16-19), each opened from the catalogue link with a demo-AI interpretation; scene 19 also asserts the app-bar Ask AI button stays on one line (UI-16). The journal-entry and inventory-item interpretations (AI-14, AI-15) have no scene (they need a posted journal or stock; see the plan README).
// Earlier still: the 18-row catalogue (scene 01), FA-8 inventory costing (FAMA-20, scene 14) and MA-10 make or buy (FAMA-21, scene 15).
// Usage: node capture-v0.47.0.mjs <address> <outDir> <seedIdsFile>   (cwd = app worktree)
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { watchDialogs } from "../../../../scripts/r3/dialogs.mjs";
import { guardedShot } from "./shoot-guard.mjs";
import { REVEAL_MARGIN, placementProblem } from "./screen.mjs";

// ERP_CAPTURE_FAKE_BROWSER (capture.selftest.mjs only, D1036 ①): a module path whose `chromium` replaces Playwright; ERP_CAPTURE_SCENES then limits the loop to the named scene functions. A real run sets neither.
const FAKE = process.env.ERP_CAPTURE_FAKE_BROWSER;
const { chromium } = FAKE ? await import(pathToFileURL(FAKE).href) : createRequire(join(process.cwd(), "package.json"))("playwright");
const [base, out, seedIdsFile] = process.argv.slice(2);
if (!base || !out || !seedIdsFile) throw new Error("usage: capture-v0.47.0.mjs <address> <outDir> <seedIdsFile>");
/** What seed-docs.mjs saved: day, journalId, orderId, quoteId, stockProduct, invoices (see that script). */
const seeded = JSON.parse(await readFile(seedIdsFile, "utf8"));
const CATALOGUE_ROWS = 63;
// UI-20: the catalogue table also holds section and chapter header rows; only a sample row has a row header.
const SAMPLE_ROWS = 'tbody tr:has(> th[scope="row"])';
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
  loadMore: { zh: "加载更多", en: "Load more" },
  notLoaded: { zh: /不在已加载的页中/u, en: /is not on the loaded pages/u },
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
  activityRatesTable: { zh: "作业分配率", en: "Activity rates" },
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
  costSample: { zh: "载入教学样例 MA-15", en: "Load teaching sample MA-15" },
  costPreview: { zh: "预览", en: "Preview" },
  costPost: { zh: "过账", en: "Post" },
  costExplain: { zh: "解读", en: "Explain" },
  costLines: { zh: "凭证行", en: "Journal lines" },
  costReverse: { zh: "冲销", en: "Reverse" },
  costConfirmReverse: { zh: "确认冲销", en: "Confirm reversal" },
  costModule: { zh: "分批法", en: "Job order costing" },
  costPosted: { zh: "已过账", en: "Posted" },
  costReversed: { zh: "已冲销", en: "Reversed" },
  // v0.37.0 (labels from packages/web/src, zh / en as the pages render them)
  fa15Schedule: { zh: "摊余成本摊销表", en: "Amortised cost schedule" },
  explainFa15: { zh: "解读这项债权投资", en: "Explain this debt investment" },
  explainFa16: { zh: "解读这项其他债权投资", en: "Explain this FVOCI debt investment" },
  fa17Schedule: { zh: "各期末公允价值与变动", en: "Closing fair values and changes" },
  explainFa17: { zh: "解读这两种处理", en: "Explain both treatments" },
  explainFa18: { zh: "解读这项减值", en: "Explain this impairment" },
  fa19Schedule: { zh: "摊余成本表（第 1 期至第 c 期）", en: "Amortised cost, periods 1 to c" },
  explainFa19: { zh: "解读这只可转债", en: "Explain this convertible bond" },
  fa20Comparison: { zh: "三种方法的各年折旧", en: "Depreciation by year, three methods" },
  explainFa20: { zh: "解读这项折旧", en: "Explain this depreciation" },
  explainRun: { zh: "解读这次结转", en: "Explain this posting" },
  costProcessSample: { zh: "载入教学样例 MA-8", en: "Load teaching sample MA-8" },
  costActivitySample: { zh: "载入教学样例 MA-7", en: "Load teaching sample MA-7" },
  glProcess: { zh: "与总账核对：在产品", en: "General ledger check: work in process" },
  glActivity: { zh: "成本库科目核对", en: "Cost pool account check" },
  glTransfers: { zh: "转出科目核对", en: "Transferred account check" },
  explainSettlement: { zh: "解读这笔核销", en: "Explain this settlement" },
  settlementResult: { zh: "核销计算与链路", en: "Settlement calculation and links" },
  selectOpenItem: { zh: "选择未结项", en: "Select open item" },
  explainAdjustment: { zh: "解读这项调整", en: "Explain this adjustment" },
  adjustmentResult: { zh: "操作计划与余额变化", en: "Action plan and balance changes" },
  adjustmentSourceLine: { zh: "原发票行 ID", en: "Original invoice line ID" },
  invoiceQuantity: { zh: "数量", en: "Quantity" },
  explainLedger: { zh: "解读这个科目的明细", en: "Explain this account's ledger" },
  // v0.39.0: labels inferred from packages/web/src (gate 2 confirms them).
  explainMa16: { zh: "解读两法利润差额", en: "Explain the profit difference" },
  explainFa21: { zh: "解读收入确认", en: "Explain the revenue recognised" },
  explainMa17: { zh: "解读三种方法比较", en: "Interpret the three methods" },
  explainFa22: { zh: "解读摊销与减值", en: "Interpret amortisation and impairment" },
  explainMa18: { zh: "解读联产品分配与加工决策", en: "Interpret joint cost allocation and processing decisions" },
  moveUpS2: { zh: /^上移 S2/u, en: /^Move up S2/u },
  staleInput: { zh: "输入已更改，请重新解读", en: "Inputs changed; interpret again" },
  testedTick: { zh: "年末减值测试", en: "Year-end impairment test" },
  capitalisedField: { zh: "开发阶段满足资本化条件的支出", en: "Development spending qualifying" },
  impairmentWithoutAsset: { zh: "没有形成无形资产，不能做减值测试。", en: "Nothing is capitalised, so there is nothing to test." },
  collapseFirst: { zh: "先收起当前解读", en: "Collapse the open interpretation first" },
  methodUnits: { zh: "工作量法", en: "Units of production" },
  methodStraight: { zh: "直线法", en: "Straight line" },
  resultChanged: { zh: "结果已更新，请重新解读", en: "Result changed; interpret again" },
  eventOpen: { zh: "解读这笔事件", en: "Explain this event" },
  eventsTable: { zh: "业务事件", en: "Business events" },
  eventView: { zh: "查看", en: "View" },
  privacy: { zh: "打开面板不发送；提交时发送给 AI", en: "Opening the panel sends nothing; Send shares with AI" },
  fxRatesTable: { zh: "汇率", en: "Rates" },
  accountsTable: { zh: "科目表", en: "Chart of accounts" },
  edit: { zh: "编辑", en: "Edit" },
  // v0.40.0: labels taken from packages/web/src (gate 2 confirms them).
  explainFa23: { zh: "解读每股收益", en: "Interpret earnings per share" },
  explainMa19: { zh: "解读现金预算", en: "Interpret cash budget" },
  explainFa24: { zh: "解读预计负债", en: "Interpret provision" },
  explainMa20: { zh: "解读经济订货量", en: "Interpret economic order quantity" },
  explainMa21: { zh: "解读高低点法", en: "Interpret the high-low method" },
  explainSalesMix: { zh: "解读多产品本量利", en: "Interpret the sales mix" },
  explainGrant: { zh: "解读政府补助", en: "Interpret the government grant" },
  fixFields: { zh: "先修正输入", en: "Fix the inputs first" },
  tradeTermsKind: { zh: "付款条件", en: "Payment terms" },
  explainFa25: { zh: "解读借款费用资本化", en: "Interpret borrowing costs" },
  reorderPoint: { zh: "再订货点（件）", en: "Reorder point (units)" },
  addItemRow: { zh: "加一项", en: "Add an item" },
  provisionWord: { zh: "计提", en: "Provision" },
  reversalWord: { zh: "转回", en: "Reversal" },
  journalNone: { zh: "本期无需调整，没有分录。", en: "Nothing changes, so there is no entry." },
  noAdjustment: { zh: "无需调整", en: "No adjustment" },
  noRepayment: { zh: "全年没有还款。", en: "Nothing is repaid this year." },
  noLoan: { zh: "年末无未还借款。", en: "No loan is owed at year end." },
  allRepaidNote: { zh: "年末借款已全部还清。", en: "Every loan is repaid by year end." },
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
// GL-COST-02/03 roles, all among the six accounts prepare.mjs seeds: process costing's four roles and the three cost pools of MA-7's sample.
const PROCESS_ACCOUNTS = { finishedGoods: "1520", workInProcess: "1510", rawMaterials: "1530", conversion: "5300" };
const ACTIVITY_POOL = "5300";
const COST_ACCOUNTS = { workInProcess: "1510", finishedGoods: "1520", rawMaterials: "1530", costOfGoodsSold: "5200", labour: "2400", overhead: "5300" };
const costBatch = (tag, kind = "JOBCOST") => `${kind}-${tag.toUpperCase()}`;
const GENERIC_AMOUNT = /\d{1,3}(?:,\d{3})*\.\d\d/u;
const MONEY_TOKEN = /(?<![\d.,])\d{1,3}(?:,\d{3})*\.\d\d(?![\d,]|\.\d)/gu;

// v0.42.0 scenes 71-75: routes and locators (top level, before the scene loop runs).
const SALES_MIX_ROUTE = /^#\/management\/sales-mix(\?|$)/u;
const GRANT_ROUTE = /^#\/government-grants(\?|$)/u;
const MINUS = (value) => new RegExp(`(?<![\\d.,])[-\\u2212]${value.replace(/[.]/gu, "\\.")}(?!\\d|,\\d|\\.\\d)`, "u");
const salesMixTable = (page) => page.locator('table[aria-labelledby="sm-mix-table"]');
const salesMixProducts = (page) => page.locator('table[aria-labelledby="sm-products-table"]');
const oldAnswer = (page) => page.locator(".ai-interpret article.ai-result .ai-interpret-answer");
const MA21_FIGURES = ["21,000.00", "15,000.00", "2.1000", "6,300.00", "19,950.00"];

// v0.44.0 scenes 76-89: routes, locators and labels (top level, before the scene loop runs). Labels and selectors come from packages/web/src/{investment-property,asset-group-impairment,cost-of-capital,cash-forecast,bank-statement}.
const IP_ROUTE = /^#\/investment-property(\?|$)/u;
const AGI_ROUTE = /^#\/asset-group-impairment(\?|$)/u;
const COC_ROUTE = /^#\/management\/cost-of-capital(\?|$)/u;
const ipTable = (page) => page.locator('table[aria-labelledby="ip-schedule"]');
const agiTable = (page) => page.locator('table[aria-labelledby="agi-allocation"]');
const cocTable = (page) => page.locator('table[aria-labelledby="coc-results"]');
const both = (zh, en) => ({ zh, en });
const L65 = {
  explainIp: both("解读投资性房地产", "Interpret the investment property"),
  explainAgi: both("解读资产组减值", "Interpret the asset group impairment"),
  explainCoc: both("解读加权平均资本成本", "Interpret the weighted average cost of capital"),
  explainCf: both("解读现金预测", "Interpret the cash forecast"),
  explainBank: both("解读对账单", "Interpret the statement"),
  yearsExceed: both("不能超过使用年限。", "Cannot exceed the useful life."),
  fixInputs: both("先修正输入", "Fix the inputs first"),
  cfStale: both("假设或数据已更改，请重新解读", "The assumptions or data have changed; interpret again"),
  refresh: both("刷新", "Refresh"),
  unscheduled: both("未排期", "Unscheduled"),
  overdueLeftOut: both("逾期未计入", "Overdue, left out"),
  below: /低于零|below zero/u,
  register: both("登记", "Register"),
  importLink: both("导入", "Import"),
  preview: both("预览", "Preview"),
  confirmImport: both("确认导入", "Confirm import"),
  cannotImport: both("无法导入，请改正以下问题：", "This cannot be imported. Correct the following:"),
  balanceMismatch: both("期初加全部流水不等于期末。", "The opening plus all lines does not equal the closing."),
  openingMismatch: both("期初与上一张对账单的期末不一致", "The opening differs from the previous statement's closing"),
  autoMatch: both("自动匹配", "Auto-match"),
  complete: both("完成对账", "Complete reconciliation"),
  reopen: both("重新打开", "Reopen"),
  reopenReason: both("重新打开的原因（1–200 字）", "Reason for reopening (1–200 characters)"),
  reopenConfirm: both("确认重新打开", "Confirm reopening"),
  match: both("确认匹配", "Match"),
  close: both("关闭", "Close"),
  crossTick: both("确认跨期", "Confirm cross-period match"),
  kind: both("类型", "Kind"),
  counter: both("对方科目", "Counter account"),
  approve: both("批准过账", "Approve posting"),
  matched: /已匹配|Matched/u,
  ambiguous: /有歧义|Ambiguous/u,
  canComplete: /差额为 0，且每行都有有效匹配：可以完成对账。|The difference is 0 and every line has a valid match: the statement can be completed\./u,
  terms: {
    bEnd: both("结束日总账余额（B_end）", "Ledger balance at the end date (B_end)"),
    tOut: both("未达账项（T_out）", "Outstanding items (T_out)"),
    tAhead: both("结束日后已匹配（T_ahead）", "Matched after the end date (T_ahead)"),
    diff: both("差额", "Difference"),
  },
  lineButton: {
    choose: (lang, n) => (lang === "zh" ? `为第 ${n} 行选择凭证` : `Choose an entry for line ${n}`),
    adjust: (lang, n) => (lang === "zh" ? `调整第 ${n} 行` : `Adjust line ${n}`),
    correct: (lang, n) => (lang === "zh" ? `更正第 ${n} 行对应的凭证` : `Correct the entry for line ${n}`),
    reverse: (lang, n) => (lang === "zh" ? `冲销第 ${n} 行的调整` : `Reverse line ${n}'s adjustment`),
  },
};
const bankCsv = (...rows) => ["date,amount,reference,description,bank_ref", ...rows].join("\n");
// The statements the window imports through the UI: March (task book FG26 §7; seed-s65.mjs holds the same rows for the seeded companies) and the April continuation.
const MARCH = {
  number: "2026-03", startDate: "2026-03-01", endDate: "2026-03-31", opening: "50000.00", closing: "58027.34",
  csv: bankCsv("2026-03-03,12000.00,,Customer receipt,BR-01", "2026-03-05,-3500.00,,Supplier payment,BR-02", "2026-03-11,-800.00,INV-0311,Supplier invoice,BR-03", "2026-03-12,-800.00,,Supplier invoice,BR-04", "2026-03-20,-450.00,,Office rent,BR-05", "2026-03-31,-35.00,BANK FEE,Bank fee,BR-06", "2026-03-31,12.34,INTEREST,Interest,BR-07", "2026-03-28,1000.00,,Customer receipt,BR-08", "2026-03-31,600.00,,Customer receipt,BR-09"),
  lines: 9,
};
const APRIL = {
  number: "2026-04", startDate: "2026-04-01", endDate: "2026-04-30", opening: "58027.34", closing: "58377.34",
  csv: bankCsv("2026-04-01,2000.00,,Customer receipt,BR-10", "2026-04-08,-1200.00,,Supplier payment,BR-11", "2026-04-09,-450.00,,Office rent,BR-12"),
  lines: 3,
};
const log = [];
await mkdir(out, { recursive: true });
let browser;
// The run starts at the end of the file (await main()), once every top-level constant of the scene code below has been initialised.
async function main() {
browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const scenes = [catalogue, flexibleBudget, capitalBudgeting, fa4Indirect, paymentCandidate, teachingOff, focusAnswer, fa5Ratios, ma7ActivityCosting, fa6BankReconciliation, ma8ProcessCosting, fa7BadDebtAllowance, ma9SpecialOrder, fa8InventoryCosting, ma10MakeOrBuy, ma11KeepOrDrop, ma12ProductMix, fa9WriteDown, fa10Appropriation, ma13InvestmentCenter, orderInterpret, journalInterpret, inventoryInterpret, quoteInterpret, invoiceListInterpret, fa11DeferredTax, ma15JobCosting, ma14TransferPricing, orderListInterpret, quoteListInterpret, invoiceDetailInterpret, fa12EquityMethod, fa13Consolidation, fa14LeaseLiability, costingPreview, costingPostReverse, fa15DebtInvestment, fa16FvociDebt, fa17FairValueInvestment, fa18ExpectedCreditLoss, fa19BondPayable, fa20Depreciation, processCostingPreview, activityCostingPostJournal, jobCostingGlCheck, settlementInterpret, adjustmentInterpret, ledgerInterpret, ma16VariableCosting, fa20UnitsOfProduction, fa21RevenueRecognition, eventInterpret, fxRateInterpret, accountInterpret, ma17SupportAllocation, dimensionInterpret, fa22IntangibleAssets, ma18JointProducts, fa23EarningsPerShare, ma19CashBudget, fa24Provisions, ma20EconomicOrderQuantity, fa25BorrowingCosts, fa9NetOffset, ma19NoBorrowing, ma21HighLow, ma21Tie, tradeTermsInterpret, tradeOtherRowBlocked, fa8AnswerLength, ma22SalesMix, ma22NotPositive, fa26Grant, fa26Widest, fa11Direction, fa27InvestmentProperty, fa27YearsExceed, fa28AssetGroupImpairment, ma23CostOfCapital, cashForecastBase, cashForecastGap, cashForecastExclude, bankImport, bankImportErrors, bankMatching, bankAdjustments, bankCompleteReopen, bankRefusalReverse, bankInterpret, bankVoided, accrualPaired, accrualYearEnd, accrualCloseBlock, scheduleInterpret, accrualJournalInterpret, accrualAskAi, sidebarAskAi, fa30Asset, fa30Equity, fa30CrossField, fa30Interpret, fa20Blocked, fa8Blocked, fa9Blocked, fa15Blocked, fa16Blocked, fa17Blocked, fa18Blocked, fa19Blocked, fa12Blocked, fa13Blocked, ma25CreditPolicy, ma26OptimalCash, fa31NonmonetaryExchange, fa32FxTranslation, fa33HeldForSale, ma27FinancialLeverage, fa14Blocked, fa10Blocked, fa11LossBlocked, fa7Blocked, ui19RoundTrip, ui20GroupedCatalogue, fa34SubsequentEvents, fa34NonAdjusting, sevBlocked, fa35ErrorCorrection, fa35Immaterial, ercBlocked, ma28DividendPolicy, ui18Step56Blocked, ui21StarColumn];
  const only = FAKE ? (process.env.ERP_CAPTURE_SCENES ?? '').split(',').filter(Boolean) : [];
  for (const name of only) must(scenes.some((scene) => scene.name === name), `unknown scene ${name}`);
  for (const combo of COMBOS) {
    const tag = `${combo.lang}-${combo.theme}-${WIDTH}`;
    for (const scene of scenes) if (only.length === 0 || only.includes(scene.name)) await inPage(combo, tag, scene);
  }
} finally {
  await browser.close();
  await writeFile(join(out, "capture-log.json"), withoutLocalPaths(JSON.stringify({ log }, null, 2)));
}
console.log(`capture done shots=${log.filter((entry) => entry.shot).length}`);
}

/** The evidence keeps no absolute local path: the app tree, the tool tree, the evidence directory and TEMP become placeholders (both slash forms, longest first). */
function withoutLocalPaths(text) {
  const roots = [
    [resolve(out), "<evidence>"],
    [resolve(dirname(new URL(import.meta.url).pathname.replace(/^\/(?=[A-Za-z]:)/u, ""))), "<tool>"],
    [resolve(process.cwd()), "<app>"],
    [resolve(tmpdir()), "%TEMP%"],
  ].sort((a, b) => b[0].length - a[0].length);
  let result = text;
  for (const [root, placeholder] of roots) {
    for (const form of [root, root.replaceAll("\\", "/"), root.replaceAll("\\", "\\\\")]) result = result.replaceAll(form, placeholder);
  }
  return result;
}

/** A probe that must answer within 5 s whatever the page does; its timer is always cleared. */
function within(promise, label) {
  let timer;
  const limit = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} timed out`)), 5000);
  });
  return Promise.race([promise, limit])
    .catch((reason) => `unavailable: ${String(reason?.message ?? reason).slice(0, 200)}`)
    .finally(() => clearTimeout(timer));
}

/** Gate 2 of v0.44.0 died on a click timeout with no screenshot. Every probe has its own short timeout, and nothing here may replace the scene's own error: the caller rethrows that whatever happens in this function. */
async function failureDiagnostics(page, scene, tag, error, pageErrors, consoleTail) {
  try {
    await writeDiagnostics(page, scene, tag, error, pageErrors, consoleTail);
  } catch {
    // diagnostics are best effort
  }
}

async function writeDiagnostics(page, scene, tag, error, pageErrors, consoleTail) {
  const shot = await within(page.screenshot({ path: join(out, `FAILED-${scene}-${tag}.png`), timeout: 5000 }).then(() => "written"), "screenshot");
  const dom = await within(
    page.evaluate(() => ({
      url: location.hash,
      readyState: document.readyState,
      animations: document.getAnimations().length,
      buttons: [...document.querySelectorAll("button")].slice(0, 25).map((button) => {
        const box = button.getBoundingClientRect();
        return { text: (button.textContent ?? "").trim().slice(0, 60), disabled: button.disabled, box: [box.x, box.y, box.width, box.height].map(Math.round) };
      }),
      dialogsOpen: document.querySelectorAll("dialog[open], [role=dialog]").length,
      mainText: (document.querySelector("main")?.innerText ?? "").slice(0, 600),
    })),
    "dom state",
  );
  const report = { scene, tag, error: String(error?.message ?? error).split("\n").slice(0, 8).join("\n"), shot, dom, pageErrors: pageErrors.slice(-10), consoleTail };
  await within(writeFile(join(out, `FAILED-${scene}-${tag}.json`), withoutLocalPaths(JSON.stringify(report, null, 2))), "report write");
}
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
    const consoleTail = [];
    try {
      page.setDefaultTimeout(WAIT_MS);
      page.on("pageerror", (error) => pageErrors.push(String(error)));
      page.on("console", (message) => { if (message.type() !== "log") consoleTail.push(`${message.type()}: ${message.text()}`.slice(0, 300)); if (consoleTail.length > 20) consoleTail.shift(); });
      await scene({ page, combo, tag });
      must(pageErrors.length === 0, `${tag} ${scene.name}: ${JSON.stringify(pageErrors)}`);
    } catch (error) {
      await failureDiagnostics(page, scene.name, tag, error, pageErrors, consoleTail);
      throw error;
    } finally {
      dialogs.close();
    }
  } finally {
    await context.close();
  }
}

/** Only a Playwright timeout (the element came and went while the catalogue reloaded) is "not ready yet"; any other error (closed page, bad selector, detached context) is thrown as it is. */
function recoverable(fallback) {
  return (error) => {
    if (error?.name === "TimeoutError") return fallback;
    throw error;
  };
}

/** Click the notice's own "Load more" (never another Load more on the page). The notice may vanish between the check and the click, so both steps use short timeouts and a failure just means "look again". */
async function loadNextPage(page, combo) {
  const more = page.getByRole("status").filter({ hasText: L.notLoaded[combo.lang] }).getByRole("button", { name: L.loadMore[combo.lang], exact: true });
  if (await more.isEnabled({ timeout: 500 }).catch(recoverable(false))) await more.click({ timeout: 1000 }).catch(recoverable());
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
  // Gate 2 (v0.39.0): after many generations the new company falls beyond the first company pages and the catalogue says so ("... is not on the loaded pages") and shows no open links; the notice's own [Load more] (the last one on the page) reads the next pages.
  // A click moves the catalogue from "unlisted" through its own loading state (no links) to either usable links or the next "unlisted". Ready is only the positive signal: no notice and an open link whose href carries company=. Loading and unlisted keep waiting (a link that vanishes between the count and the href read is just "not ready", so the read is short and never auto-waits for 30 s); unlisted requests the next page.
  const deadline = Date.now() + Number(process.env.ERP_CAPTURE_CATALOGUE_WAIT_MS ?? WAIT_MS * 2);
  const openLinks = table.getByRole("link", { name: L.open[combo.lang] });
  while (true) {
    must(Date.now() < deadline, `${combo.lang} the generated company is still not on the loaded pages`);
    if (await page.getByText(L.notLoaded[combo.lang]).count()) {
      await loadNextPage(page, combo);
    } else if ((await openLinks.count()) && /[?&]company=/u.test((await openLinks.first().getAttribute("href", { timeout: 500 }).catch(recoverable(null))) ?? "")) {
      break;
    }
    await page.waitForTimeout(100);
  }
  return table;
}

/**
 * Click a catalogue "open" link only once its href carries company= (the link renders before the host company loads and would land on DEFAULT).
 * Gate 2 (v0.39.0, window 2): after generate() was ready the company list refetched and the catalogue fell back to "not on the loaded pages" with no links, so the sample link is awaited with the same loop as generate(): while the notice shows, load the next page; click only on the positive signal (this sample's link present with company= in its href).
 */
async function openSample(page, combo, id) {
  const link = page.getByRole("link", { name: `${L.open[combo.lang]} ${id}`, exact: true });
  const deadline = Date.now() + Number(process.env.ERP_CAPTURE_CATALOGUE_WAIT_MS ?? WAIT_MS * 2);
  while (true) {
    must(Date.now() < deadline, `${id} open link never got company= in its href (the catalogue stayed unlisted or loading)`);
    if (await page.getByText(L.notLoaded[combo.lang]).count()) {
      await loadNextPage(page, combo);
    } else if ((await link.count()) && /[?&]company=/u.test((await link.getAttribute("href", { timeout: 500 }).catch(recoverable(null))) ?? "")) {
      // The click is inside the loop with a short timeout: a relapse between the href read and the click (link gone) is "not ready" again, not a 30 s auto-wait.
      if (await link.click({ timeout: 1000 }).then(() => true, recoverable(false))) return;
    }
    await page.waitForTimeout(100);
  }
}

async function catalogue({ page, combo, tag }) {
  const table = await generate(page, combo);
  const rows = await table.locator(SAMPLE_ROWS).count();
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
    must((await table.locator(SAMPLE_ROWS).count()) === CATALOGUE_ROWS, `${tag} catalogue is not ${CATALOGUE_ROWS} rows at the shot`);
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
  await page.getByRole("link", { name: L.ledgerNav[combo.lang], exact: true }).first().click();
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
  await page.getByRole("table", { name: L.activityRatesTable[combo.lang] }).waitFor();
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
  // UI-16 (D996): the app-bar "✦ Ask AI" button (.appbar .appbar-ai[aria-haspopup="dialog"]; since NAV-01 the favourite button shares the class) keeps one line; text boxes of its visible nodes must share one horizontal band (as in packages/infra/test/support/appbar-fit.ts), and the page must not overflow sideways.
  const oneLine = async () => {
    const bar = await page.locator(".appbar .appbar-ai[aria-haspopup=\"dialog\"]").evaluate((button) => {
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
function badgeInViewport(page, combo, width = WIDTH) {
  return page.getByText(L.badge[combo.lang]).evaluateAll(
    (els, size) =>
      els.some((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden" &&
          r.top >= 0 && r.left >= 0 && r.bottom <= size.h && r.right <= size.w;
      }),
    { w: width, h: page.viewportSize().height },
  );
}

/** Asserts width, the stored language, theme and teaching switch and a demo-AI badge inside the viewport, then shoots. */
async function shoot(page, combo, name, opts = {}) {
  const teaching = opts.teaching ?? true;
  const width = opts.width ?? WIDTH;
  if (!opts.keepScroll) await page.evaluate(() => window.scrollTo(0, 0));
  const state = await page.evaluate(() => ({
    width: window.innerWidth,
    prefs: JSON.parse(window.localStorage.getItem("erp.workspace.preferences.v1") ?? "{}"),
  }));
  must(state.width === width, `${name}: width ${state.width}`);
  must(state.prefs.language === combo.lang, `${name}: language pref ${state.prefs.language}`);
  must(state.prefs.theme === combo.theme, `${name}: theme pref ${state.prefs.theme}`);
  must(state.prefs.teaching === teaching, `${name}: teaching pref ${state.prefs.teaching}`);
  // v0.44.0: opts.noBadge names a page with no ✦ (bank register, import, a dialog, a voided statement); the reason is logged and no AI content is on that screen.
  const badgeVisible = await badgeInViewport(page, combo, width);
  if (opts.noBadge) must(!badgeVisible, `${name}: a no-badge shot shows a demo-AI badge (${opts.noBadge})`);
  else if (!opts.badgeOptional) must(badgeVisible, `${name}: demo-AI badge not inside the viewport`);
  let sha256 = null;
  const noLoading = async (when) =>
    must((await page.getByText(/正在加载|Loading/u).count()) === 0, `${name}: loading state ${when}`);
  await guardedShot({
    settle: async () => {
      await noLoadingStable(page, name);
      await opts.settle?.();
    },
    check: async (when) => {
      await noLoading(when);
      if (!opts.noBadge && !opts.badgeOptional) must(await badgeInViewport(page, combo, width), `${name}: demo-AI badge not inside the viewport ${when}`);
      await opts.check?.();
    },
    capture: async () => {
      await page.screenshot({ path: join(out, `${name}.png`), fullPage: false });
      sha256 = createHash("sha256").update(await readFile(join(out, `${name}.png`))).digest("hex");
    },
    record: () => log.push({ shot: `${name}.png`, sha256, state, badgeVisible, ...(opts.noBadge ? { badgeExempt: opts.noBadge } : {}) }),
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
    if (top !== null && element.contains(top)) return "";
    return top === null ? "nothing" : `${top.tagName.toLowerCase()} "${(top.textContent ?? "").slice(0, 30)}"`;
  });
  must(uncovered === "", `${what} is covered by another element (${uncovered})`);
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
async function shootInterpretation(page, combo, name, { anchor, checkAnswer, withheld = [] }) {
  const check = async () => {
    await anchor();
    await mustBeOnScreen(page, page.locator(".ai-interpret article.ai-result .ai-interpret-answer"), `${name} interpretation answer`);
    const answer = await answerText(page);
    await checkAnswer(answer);
    for (const identifier of [...WITHHELD, ...withheld])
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
// v0.37.0: `anchor` (page, combo) => Locator replaces the result table when the key figures sit in a summary region, and `answerFigure` may be a list: every pattern must match.
/** Records how a scene reached its page and the location.hash read afterwards, and asserts the route (TEMPLATE rule: arrival action plus actual hash). */
async function recordArrival(page, tag, id, action, route) {
  const hash = await page.evaluate(() => location.hash);
  log.push({ step: `${tag} ${id} arrival`, action, hash });
  must(route.test(hash), `${tag} ${id} arrived at ${hash}, expected ${route}`);
}

async function calculatorInterpret({ page, combo, tag }, { id, table, figure, explain, name, answerFigure, also, anchor, route, still = false, setup }) {
  await generate(page, combo);
  await openSample(page, combo, id);
  if (route) await recordArrival(page, tag, id, `catalogue link "${L.open[combo.lang]} ${id}" clicked`, route);
  // `setup` (v0.47.0): a step that changes the sample before the scene reads it, such as choosing the other branch of a yes/no input.
  if (setup) await setup(page, combo);
  const results = anchor ? anchor(page, combo) : page.getByRole("table", { name: table[combo.lang], exact: true });
  await results.waitFor();
  // `still` (v0.42.0 scenes): the page is positioned once before each shot and the checks only observe.
  const shown = async () => {
    if (!still) await revealTop(page, results);
    await mustBeOnScreen(page, results, `${tag} ${id} result table`);
    must(figure.test(await results.innerText()), `${tag} ${id} key figure not in the result table`);
    await also(page, combo, tag);
  };
  if (still) await revealTop(page, results);
  await shown();
  await page.getByRole("button", { name: new RegExp(explain[combo.lang], "u") }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  const quoted = async () => {
    await shown();
    if (still) await mustBeOnScreen(page, page.locator(".ai-interpret article.ai-result .ai-interpret-answer"), `${tag} ${id} answer`);
    const now = await answerText(page);
    for (const pattern of [typeof answerFigure === "function" ? answerFigure(combo) : answerFigure].flat()) must(pattern.test(now), `${tag} ${id} answer does not quote the key figure: ${now} (${pattern})`);
  };
  if (still) await revealTop(page, results);
  await quoted();
  log.push({ step: `${tag} ${id} answer`, answer: await answerText(page) });
  await shoot(page, combo, `${name}-${tag}`, still ? { keepScroll: true, check: quoted } : { check: quoted });
}

// FA-11 (FAMA-28): current tax 255,000.00 and deferred tax -2,500.00 give the expense 252,500.00; the answer quotes the unformatted strings of the context.
function fa11DeferredTax(args, { name = "26-fa11-deferred-tax", extra = [], still = false } = {}) {
  const journal = async (page, _combo, tag) => {
    const preview = page.locator('section[aria-labelledby="deferred-tax-journal"]');
    await mustBeOnScreen(page, preview.locator("table"), `${tag} FA-11 journal preview`);
    must((await preview.locator("tbody tr").count()) >= 2, `${tag} FA-11 journal preview has fewer than two lines`);
    must(/252,500\.00/u.test(await preview.innerText()), `${tag} FA-11 journal preview does not carry the expense 252,500.00`);
  };
  return calculatorInterpret(args, { id: "FA-11", table: L.fa11Results, figure: /252,500\.00/u, explain: L.explainFa11, name, answerFigure: [/(?<![\d.,])252,?500(?:\.00)?(?![\d.,])/u, ...extra], also: journal, still });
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

// ---- v0.37.0 calculators (scenes 37-42, FA-15..FA-20): opened from the catalogue link like 32-34; the figures come from packages/core/src/textbook/fa15..fa20 and the demo-AI tests ----

/** The page's formatted amount ("1,000,000.00"), not part of a longer number. */
function money(value) {
  return new RegExp(`(?<![\\d.,])${value.replace(/[.]/gu, "\\.")}(?!\\d|,\\d|\\.\\d)`, "u");
}
/** The answer's unformatted amount ("1000000.00"): optional thousands commas, a ".00" tail optional. */
function plain(value) {
  const [whole, fraction = ""] = value.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/gu, ",?");
  const tail = fraction === "00" || fraction === "" ? "(?:\\.00)?" : `\\.${fraction}`;
  return new RegExp(`(?<![\\d.,])${grouped}${tail}(?!\\d|[.,]\\d)`, "u");
}
/** A check for `also`: each figure sits in the text of the first element matching `selector`; the layout of that element is logged, not asserted. */
function regionFigures(selector, what, figures, { every = false } = {}) {
  return async (page, _combo, tag) => {
    const region = page.locator(selector).first();
    await region.waitFor();
    // `every`: the page carries several matching summaries; the figures may sit in any of them.
    const text = every ? (await page.locator(selector).allInnerTexts()).join(" ") : await region.innerText();
    for (const figure of figures) must(figure.test(text), `${tag} ${what} does not carry ${figure}: ${text}`);
  };
}
/** Runs several `also` checks one after the other. */
function allOf(...checks) {
  return async (page, combo, tag) => {
    for (const check of checks) await check(page, combo, tag);
  };
}
function rowsOf(selector, what, count) {
  return async (page, _combo, tag) => {
    const rows = await page.locator(`${selector} tbody tr`).count();
    must(rows === count, `${tag} ${what} shows ${rows} rows, not ${count}`);
  };
}

// FA-15 (FAMA-33): 1,000,000.00 bought at 1,000,000.00, effective rate 9.9953 %, interest total 545,000.00 over 5 periods; the answer quotes them unformatted.
function fa15DebtInvestment(args) {
  const summary = regionFigures(".debt-investment-summary", "FA-15 summary", [money("1,000,000.00"), /9\.9953\s*%/u, money("545,000.00")], { every: true });
  return calculatorInterpret(args, { id: "FA-15", table: L.fa15Schedule, figure: GENERIC_AMOUNT, explain: L.explainFa15, name: "37-fa15-debt-investment", answerFigure: [plain("1000000.00"), /9\.9953/u, plain("545000.00")], anchor: (page) => page.locator(".debt-investment-summary").first(), also: allOf(summary, rowsOf(".debt-investment-schedule", "FA-15 schedule", 5), journalSection("debt-investment-journal", "FA-15", GENERIC_AMOUNT)) });
}

// FA-16 (FAMA-34): the carrying amount 312,548.91 and the OCI balance 14,451.09 at disposal.
function fa16FvociDebt(args) {
  const summary = regionFigures(".fvoci-debt-summary", "FA-16 summary", [money("312,548.91"), money("14,451.09")], { every: true });
  return calculatorInterpret(args, { id: "FA-16", figure: GENERIC_AMOUNT, explain: L.explainFa16, name: "38-fa16-fvoci-debt", answerFigure: [plain("312548.91"), plain("14451.09")], anchor: (page) => page.locator(".fvoci-debt-summary").first(), also: allOf(summary, rowsOf(".fvoci-debt-schedule", "FA-16 schedule", 3), journalSection("fvoci-debt-journal", "FA-16", GENERIC_AMOUNT, { tall: true })) });
}

// FA-17 (FAMA-35): FVTPL profit 70,000.00 and the dividends of the FVOCI instrument 12,000.00, retained earnings 58,000.00 at its disposal.
function fa17FairValueInvestment(args) {
  const regions = regionFigures("section[aria-labelledby='fair-value-investment-journal']", "FA-17 journal", [GENERIC_AMOUNT]);
  const figures = async (page, _combo, tag) => {
    const text = await page.locator("main").first().innerText();
    for (const figure of [money("70,000.00"), money("12,000.00"), money("58,000.00")]) must(figure.test(text), `${tag} FA-17 page does not carry ${figure}`);
  };
  return calculatorInterpret(args, { id: "FA-17", table: L.fa17Schedule, figure: GENERIC_AMOUNT, explain: L.explainFa17, name: "39-fa17-fair-value-investment", answerFigure: [plain("70000.00"), plain("12000.00"), plain("58000.00")], also: allOf(figures, rowsOf(".fair-value-investment-schedule", "FA-17 schedule", 2), regions) });
}

// FA-18 (FAMA-36): the closing allowance in the totals region is 230,000.00 over 4 periods; the answer states 200000.00 + 19990.65 + 10009.35 = 230000.00.
function fa18ExpectedCreditLoss(args) {
  const totals = "[aria-labelledby='expected-credit-loss-totals']";
  return calculatorInterpret(args, { id: "FA-18", figure: money("230,000.00"), explain: L.explainFa18, name: "40-fa18-expected-credit-loss", answerFigure: [plain("230000.00"), plain("19990.65"), plain("10009.35")], anchor: (page) => page.locator(totals), also: allOf(regionFigures(".expected-credit-loss-schedule", "FA-18 schedule", [money("93,511.09")]), rowsOf(".expected-credit-loss-schedule", "FA-18 schedule", 4), journalSection("expected-credit-loss-journal", "FA-18", GENERIC_AMOUNT)) });
}

// FA-19 (FAMA-37): the liability part 87,011.57 and the equity part 12,988.43 at issue; at conversion 91,830.26 and 94,818.69.
function fa19BondPayable(args) {
  const split = regionFigures("[aria-labelledby='bond-payable-split']", "FA-19 split", [money("87,011.57"), money("12,988.43")]);
  const conversion = regionFigures("[aria-labelledby='bond-payable-conversion']", "FA-19 conversion", [money("91,830.26"), money("94,818.69")]);
  return calculatorInterpret(args, { id: "FA-19", table: L.fa19Schedule, figure: money("4,350.58"), explain: L.explainFa19, name: "41-fa19-bond-payable", answerFigure: [plain("87011.57"), plain("12988.43"), plain("91830.26"), plain("94818.69")], also: allOf(split, conversion, rowsOf(".bond-payable-schedule", "FA-19 schedule", 2), journalSection("bond-payable-journal", "FA-19", GENERIC_AMOUNT)) });
}

// FA-20 (FAMA-38): depreciable amount 96,000.00; double declining 40,000.00 in year 1 and 8,800.00 in year 4, then straight line from year 4; the answer quotes 96000.00, 19200.00, 40000.00 and 32000.00.
function fa20Depreciation(args) {
  const detail = async (page, _combo, tag) => {
    const rows = page.locator("section[aria-labelledby='depreciation-detail'] tbody tr");
    const first = await rows.nth(0).innerText();
    const fourth = await rows.nth(3).innerText();
    must(money("40,000.00").test(first), `${tag} FA-20 detail year 1 does not show 40,000.00: ${first}`);
    must(money("8,800.00").test(fourth), `${tag} FA-20 detail year 4 does not show 8,800.00: ${fourth}`);
  };
  return calculatorInterpret(args, { id: "FA-20", table: L.fa20Comparison, figure: GENERIC_AMOUNT, explain: L.explainFa20, name: "42-fa20-depreciation", answerFigure: [plain("96000.00"), plain("19200.00"), plain("40000.00"), plain("32000.00")], also: allOf(regionFigures(".depreciation-summary", "FA-20 summary", [money("96,000.00")]), detail, regionFigures("section[aria-labelledby='depreciation-entry']", "FA-20 first-year entry", [money("40,000.00")])) });
}

/** Opens "New posting", fills in the MA-15 sample, a batch number of this run, the date and the six accounts, then previews. */
async function fillAndPreview(page, combo, tag, { type = "jobCosting", kind = "JOBCOST" } = {}) {
  await page.goto(`${base}/#/costing-postings/new?company=DEFAULT`);
  const form = page.locator(`section[aria-label="${L.costNew[combo.lang]}"]`);
  await form.waitFor();
  // v0.37.0 (GL-COST-02/03): process and activity costing are chosen by the source type radio, each with its own MA sample, accounts and (process only) method.
  if (type !== "jobCosting") await form.locator(`input[type=radio][name="costing-sourceType"][value="${type}"]`).check();
  const sample = { jobCosting: L.costSample, processCosting: L.costProcessSample, activityCosting: L.costActivitySample }[type];
  await form.getByRole("button", { name: sample[combo.lang] }).click();
  await form.locator("#costing-sourceRef").fill(costBatch(tag, kind));
  await form.locator("#costing-accountingDate").fill(seeded.day);
  if (type === "processCosting") {
    await form.locator('input[type=radio][name="costing-method"][value="fifo"]').check();
    for (const [role, code] of Object.entries(PROCESS_ACCOUNTS)) await form.locator(`#costing-account-${role}`).selectOption(code);
  } else if (type === "activityCosting") {
    await form.locator("#costing-account-workInProcess").selectOption(COST_ACCOUNTS.workInProcess);
    for (const row of [1, 2, 3]) await form.locator(`#costing-account-pool-${row}`).selectOption(ACTIVITY_POOL);
  } else for (const [role, code] of Object.entries(COST_ACCOUNTS)) await form.locator(`#costing-account-${role}`).selectOption(code);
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
  // AI-22 (#817): the run detail carries "✦ 解读这次结转" beside its heading; the answer says the run was reversed and, like the scope's disclosure, names no batch number, journal id, account code or date.
  await detail.getByRole("button", { name: new RegExp(L.explainRun[combo.lang], "u") }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  const reversedWord = { zh: "已冲销", en: "has been reversed" }[combo.lang];
  const quoted = async () => {
    await final();
    const now = await answerText(page);
    must(now.includes(reversedWord), `${tag} cost posting run answer does not say the run ${reversedWord}: ${now}`);
    must(!now.includes(costBatch(tag)), `${tag} cost posting run answer carries the batch number ${costBatch(tag)}`);
    for (const code of Object.values(COST_ACCOUNTS)) must(!now.includes(code), `${tag} cost posting run answer carries the account code ${code}`);
  };
  await quoted();
  log.push({ step: `${tag} cost posting run answer`, answer: await answerText(page) });
  await shoot(page, combo, `36-costing-post-reverse-${tag}`, { keepScroll: true, check: quoted });
}

// ---- v0.37.0 scenes 43-45 (GL-COST-02/03/05, #818): the preview carries the "GL check" tables; the shot has them and the ✦ answer on screen. Sources: packages/web/src/costing-posting/{gl-check-tables,job-gl-check-tables}.tsx; captions in costing-labels(.ts|-en.ts) glCheck.*

/** The GL check regions: a div.grid-wrap[role=region] named with the table caption (a prefix for the process one, which appends the account). */
function glRegion(page, combo, caption) {
  return page.locator(".costing-gl-check").getByRole("region", { name: new RegExp(`^${caption[combo.lang]}`, "u") });
}

/** Opens the ✦ on the costing preview, runs the demo and returns once the answer is shown. */
async function askPreview(page, combo, preview) {
  await preview.getByRole("button", { name: combo.lang === "zh" ? /^✦ 解读$/u : /^✦ Explain$/u }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
}

/** Shared by 43-45: the GL check regions and lines on screen, the answer quoting the figures and carrying no account code, one shot. */
async function costingGlShot({ page, combo, tag }, { preview, regions, lines, answerFigure, lineFigures, regionFigures = [], name, label, minLines = 4 }) {
  // Scroll once to the last region (earlier ones sit above it), then assert everything in that one viewport; nothing below scrolls again.
  const arrange = async () => {
    // The lines sit below the regions: size the viewport to the page span of regions + lines as the tall journal previews do, then reveal its top.
    const targets = [...regions, lines];
    // Resizing re-lays the page out (the heights change with the width of the columns), so measure and resize twice.
    for (let pass = 0; pass < 2; pass++) {
      const boxes = [];
      for (const target of targets) {
        await target.scrollIntoViewIfNeeded();
        const box = await target.boundingBox();
        const scrollY = await page.evaluate(() => window.scrollY);
        boxes.push({ y: box.y + scrollY, height: box.height });
      }
      const top = Math.min(...boxes.map((box) => box.y));
      const bottom = Math.max(...boxes.map((box) => box.y + box.height));
      await page.setViewportSize({ width: WIDTH, height: Math.max(HEIGHT, Math.ceil(bottom - top) + 2 * REVEAL_MARGIN + 60) });
      await revealTop(page, targets[boxes.findIndex((box) => box.y === top)]);
      await page.waitForTimeout(300);
    }
    await page.waitForTimeout(200);
  };
  const shown = async (withAnswer) => {
    for (const region of regions) {
      await mustBeOnScreen(page, region, `${tag} ${label} GL check`);
      must((await region.locator("tbody tr").count()) >= 1, `${tag} ${label} GL check table has no rows`);
    }
    must((await lines.locator("tbody tr").count()) >= minLines, `${tag} ${label} preview lines are missing`);
    await mustBeOnScreen(page, lines, `${tag} ${label} preview lines`);
    const regionText = (await Promise.all(regions.map((region) => region.innerText()))).join(" ");
    for (const figure of regionFigures) must(regionText.includes(figure), `${tag} ${label} GL check does not carry ${figure}`);
    const lineText = await lines.innerText();
    for (const figure of lineFigures) must(lineText.includes(figure), `${tag} ${label} preview lines do not carry ${figure}`);
    if (withAnswer) await mustBeOnScreen(page, page.locator(".ai-interpret article.ai-result .ai-interpret-answer"), `${tag} ${label} interpretation answer`);
  };
  await arrange();
  await shown(false);
  await askPreview(page, combo, preview);
  await arrange();
  const quoted = async () => {
    await shown(true);
    const now = await answerText(page);
    for (const pattern of [typeof answerFigure === "function" ? answerFigure(combo) : answerFigure].flat()) must(pattern.test(now), `${tag} ${label} answer does not quote the figure: ${now} (${pattern})`);
    for (const code of [...Object.values(COST_ACCOUNTS), ...Object.values(PROCESS_ACCOUNTS)]) must(!now.includes(code), `${tag} ${label} answer carries the account code ${code}`);
  };
  await quoted();
  log.push({ step: `${tag} ${label} answer`, answer: await answerText(page) });
  await shoot(page, combo, `${name}-${tag}`, { keepScroll: true, check: quoted });
}

// Scene 43 (GL-COST-02): process costing, FIFO, MA-8 sample; the GL check table for work in process; the answer quotes 43,680.00 and 10,800.00 unformatted.
async function processCostingPreview({ page, combo, tag }) {
  const preview = await fillAndPreview(page, combo, tag, { type: "processCosting", kind: "PROCCOST" });
  const lines = preview.getByRole("table", { name: L.costLines[combo.lang], exact: true });
  const summary = preview.locator("table.costing-summary");
  const caption = await summary.locator("caption").innerText();
  must(caption.includes(combo.lang === "zh" ? "先进先出法" : "FIFO"), `${tag} process costing summary is not FIFO: ${caption}`);
  await costingGlShot({ page, combo, tag }, { preview, regions: [glRegion(page, combo, L.glProcess)], lines, answerFigure: [plain("43680.00"), plain("10800.00")], lineFigures: ["43,680.00", "5,320.00", "26,000.00", "23,000.00"], regionFigures: ["10,800.00"], name: "43-costing-process-gl-check", label: "GL-COST-02" });
}

// Scene 44 (GL-COST-03): activity costing, MA-7 sample, three cost pools; the cost pool account check table, the answer quotes 100,000.00. After the shot the run is posted and its journal must carry the source module ABCCOST.
async function activityCostingPostJournal({ page, combo, tag }) {
  const preview = await fillAndPreview(page, combo, tag, { type: "activityCosting", kind: "ABCCOST" });
  const lines = preview.getByRole("table", { name: L.costLines[combo.lang], exact: true });
  const caption = await preview.locator("table.costing-summary caption").innerText();
  must(caption.includes(combo.lang === "zh" ? "作业成本法" : "activity-based costing"), `${tag} activity costing summary caption is wrong: ${caption}`);
  await costingGlShot({ page, combo, tag }, { preview, regions: [glRegion(page, combo, L.glActivity)], lines, answerFigure: [plain("100000.00")], lineFigures: ["100,000.00", "30,000.00", "20,000.00", "50,000.00"], name: "44-costing-activity-gl-check", label: "GL-COST-03" });
  await page.getByRole("button", { name: L.costPost[combo.lang], exact: true }).click();
  await page.waitForURL(/#\/costing-postings\/[0-9a-f-]{36}/u);
  const journals = page.locator('section[aria-labelledby="costing-journals"]');
  const href = await journals.locator("dd a").first().getAttribute("href");
  await page.goto(new URL(href, page.url()).href);
  await page.getByText(costBatch(tag, "ABCCOST"), { exact: false }).first().waitFor();
  const body = await page.locator("div.body").innerText();
  must(/(?:来源模块|Source module): ABCCOST/u.test(body), `${tag} the posted journal does not show the source module ABCCOST: ${body}`);
}

// Scene 45 (GL-COST-05): the MA-15 job costing preview shows two GL check tables (work in process, transferred accounts). A batch number of its own (JOBGL), because the GL check is shown only for a fresh preview and scene 36 posts JOBCOST.
async function jobCostingGlCheck({ page, combo, tag }) {
  const preview = await fillAndPreview(page, combo, tag, { kind: "JOBGL" });
  const lines = preview.getByRole("table", { name: L.costLines[combo.lang], exact: true });
  must(/(?<![\d.,])2,000\.00(?![\d.,])/u.test(await preview.innerText()), `${tag} job costing preview does not carry the under-applied 2,000.00`);
  const answerFigure = /少分配 ?(?<![\d.,])2,?000(?:\.00)? ?元|under-applied (?<![\d.,])2,?000(?:\.00)?(?!\d|[.,]\d) is debited/u;
  const regions = [glRegion(page, combo, L.glProcess), glRegion(page, combo, L.glTransfers)];
  must((await regions[1].locator("tbody tr").count()) === 3, `${tag} the transferred account check does not show 3 rows`);
  await costingGlShot({ page, combo, tag }, { preview, regions, lines, answerFigure, lineFigures: ["42,000.00", "40,500.00", "102,000.00"], name: "45-costing-job-gl-check", label: "MA-15 GL-COST-05", minLines: 3 });
}

// ---- v0.37.0 scenes 46-48 (AI-23/24/25): the ✦ on the settlement preview, the adjustment preview and an account's ledger.

/** A money token of the page text, which the answer must quote too (the settlement and adjustment amounts depend on the saved invoices' tax). */
function quotesPageAmount(region, what) {
  return async (answer) => {
    const amounts = [...new Set((await region.innerText()).match(MONEY_TOKEN) ?? [])];
    must(amounts.length > 0, `${what}: the result region shows no amount`);
    must(amounts.some((amount) => answer.includes(amount)), `${what}: the answer quotes none of the page amounts ${amounts.join(", ")}: ${answer}`);
  };
}

// Scene 46 (AI-23): the receipt-side settlement preview of the seeded AR stock sale; settlement-interpret-button.tsx, labels tset.*.
async function settlementInterpret({ page, combo, tag }) {
  await page.goto(`${base}/#/trade-settlements?company=DEFAULT`);
  await page.locator("#tset-side").selectOption("AR");
  await page.locator("#tset-party").fill(seeded.settlementParty);
  for (const field of ["accountingDate", "documentDate", "taxDate"]) await page.locator(`#tset-${field}`).fill(seeded.day);
  await page.getByRole("checkbox", { name: new RegExp(`${L.selectOpenItem[combo.lang]} ${seeded.settlementInvoice}`, "u") }).check();
  await page.getByRole("button", { name: L.costPreview[combo.lang], exact: true }).click();
  const region = page.getByRole("region", { name: L.settlementResult[combo.lang], exact: true });
  await region.waitFor();
  await askInterpretation(page, combo, L.explainSettlement);
  await revealBottom(page, region);
  const check = quotesPageAmount(region, `${tag} settlement`);
  await shootInterpretation(page, combo, `46-settlement-interpret-${tag}`, {
    anchor: async () => {
      await mustBeOnScreen(page, region, `${tag} settlement result`);
    },
    checkAnswer: check,
  });
}

// Scene 47 (AI-24): a credit adjustment of 2 units of the seeded service invoice's line L1; action-interpret-button.tsx, labels tadj.*.
async function adjustmentInterpret({ page, combo, tag }) {
  await page.goto(`${base}/#/trade-adjustments?company=DEFAULT`);
  await page.locator("#tadj-kind").selectOption("credit");
  await page.locator("#tadj-sourceId").selectOption(seeded.adjustmentSource);
  for (const field of ["accountingDate", "documentDate", "taxDate"]) await page.locator(`#tadj-${field}`).fill(seeded.day);
  await page.getByLabel(L.adjustmentSourceLine[combo.lang], { exact: true }).fill("L1");
  await page.getByLabel(L.invoiceQuantity[combo.lang], { exact: true }).fill("2");
  await page.getByRole("button", { name: L.costPreview[combo.lang], exact: true }).click();
  const region = page.getByRole("region", { name: L.adjustmentResult[combo.lang], exact: true });
  await region.waitFor();
  await askInterpretation(page, combo, L.explainAdjustment);
  await revealBottom(page, region);
  const check = quotesPageAmount(region, `${tag} adjustment`);
  await shootInterpretation(page, combo, `47-adjustment-interpret-${tag}`, {
    anchor: async () => {
      await mustBeOnScreen(page, region, `${tag} adjustment result`);
    },
    checkAnswer: check,
  });
}

// Scene 48 (AI-25): the unadjusted ledger of revenue account 4000 (at least four lines, seed-docs.mjs); the excerpt in the answer is only the first three rows and says so. ledger-interpret.ts, demo-ai-ledger-account.ts.
async function ledgerInterpret({ page, combo, tag }) {
  await page.goto(`${base}/#/ledger?company=DEFAULT&month=${seeded.day.slice(0, 7)}&stage=unadjusted&account=${seeded.ledgerAccount}`);
  // The table is virtual: its tbody also holds two spacer rows, so only the data rows (.journal-row) count.
  const rows = page.locator(".ledger-detail tbody tr.journal-row");
  await rows.first().waitFor();
  must((await rows.count()) >= 4, `${tag} the ledger of ${seeded.ledgerAccount} shows fewer than four rows`);
  await askInterpretation(page, combo, L.explainLedger);
  await revealTop(page, page.locator(".ledger-detail"));
  await shootInterpretation(page, combo, `48-ledger-interpret-${tag}`, {
    anchor: async () => {
      for (const index of [0, 1, 2]) await mustBeOnScreen(page, rows.nth(index), `${tag} ledger row ${index + 1}`);
    },
    checkAnswer: (answer) => {
      const total = Number((answer.match(combo.lang === "zh" ? /共 (\d+) 行/u : /over (\d+) rows/u) ?? [])[1]);
      const first = Number((answer.match(combo.lang === "zh" ? /摘录只是前 (\d+) 行/u : /just the first (\d+) rows/u) ?? [])[1]);
      must(total >= 4, `${tag} ledger answer does not state at least four rows: ${answer}`);
      must(first === 3, `${tag} ledger answer's excerpt is not the first 3 rows: ${answer}`);
    },
  });
}

// ---- v0.39.0 scenes 49-54 (FAMA-39/40/41, AI-26/27/28). Selectors and labels are inferred from packages/web/src and need the gate-2 real-Chrome run (see scripts/README.md).

// Scene 49 (MA-16, FAMA-39): the sample sells 8,000 of 10,000 units; variable costing profit 56,000.00, absorption costing profit 80,000.00, difference 24,000.00 (absorption higher). Both profit statements and the summary must be on screen; the answer quotes the three unformatted.
function ma16VariableCosting(args) {
  const statements = async (page, _combo, tag) => {
    for (const id of ["variable-costing-variable", "variable-costing-absorption"]) await mustBeOnScreen(page, page.locator(`table#${id}`), `${tag} MA-16 statement ${id}`);
    await regionFigures(".variable-costing-summary", "MA-16 summary", [money("56,000.00"), money("80,000.00"), money("24,000.00")])(page, _combo, tag);
  };
  return calculatorInterpret(args, { id: "MA-16", figure: money("24,000.00"), explain: L.explainMa16, name: "49-ma16-variable-costing", answerFigure: [plain("56000.00"), plain("80000.00"), plain("24000.00")], anchor: (page) => page.locator(".variable-costing-summary"), also: statements });
}

// Scene 50 (FA-20 units of production, FAMA-40): the sample asset (depreciable amount 96,000.00) on units of production with 100,000 / 20,000 / 10,000 units gives 9,600.00 for the period and the shown-only unit amount 0.9600. After interpreting, switching back to straight line must raise the "result changed" hint beside the unchanged answer (second shot, 50b).
async function fa20UnitsOfProduction({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "FA-20");
  await page.locator(".depreciation-summary").first().waitFor();
  await page.getByRole("radio", { name: L.methodUnits[combo.lang], exact: true }).check();
  for (const [field, value] of [["totalUnits", "100000"], ["priorUnits", "20000"], ["periodUnits", "10000"]]) await page.locator(`#depreciation-${field}`).fill(value);
  const units = page.locator('section[aria-labelledby="depreciation-units"]');
  await units.waitFor();
  const shown = async () => {
    await revealTop(page, units);
    await mustBeOnScreen(page, units, `${tag} FA-20 units block`);
    const text = await units.innerText();
    must(money("9,600.00").test(text), `${tag} FA-20 units block does not show the period depreciation 9,600.00: ${text}`);
    must(/(?<![\d.,])0\.9600(?!\d)/u.test(text), `${tag} FA-20 units block does not show the unit amount 0.9600: ${text}`);
  };
  await shown();
  await page.getByRole("button", { name: new RegExp(L.explainFa20[combo.lang], "u") }).click();
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
  const quoted = async () => {
    await shown();
    const now = await answerText(page);
    for (const pattern of [plain("9600.00"), /(?<![\d.,])0\.9600(?!\d)/u]) must(pattern.test(now), `${tag} FA-20 units answer does not quote ${pattern}: ${now}`);
  };
  await quoted();
  log.push({ step: `${tag} FA-20 units answer`, answer: await answerText(page) });
  await shoot(page, combo, `50-fa20-units-of-production-${tag}`, { check: quoted });
  await page.getByRole("radio", { name: L.methodStraight[combo.lang], exact: true }).check();
  const head = page.locator(".depreciation-head");
  const hint = head.getByText(L.resultChanged[combo.lang], { exact: true });
  await hint.waitFor();
  const stale = async () => {
    await revealTop(page, head);
    await mustBeOnScreen(page, hint, `${tag} FA-20 result-changed hint`);
    await mustBeOnScreen(page, page.locator(".ai-interpret article.ai-result .ai-interpret-answer"), `${tag} FA-20 old answer`);
    const now = await answerText(page);
    must(plain("9600.00").test(now), `${tag} FA-20 the old units answer is gone after switching back: ${now}`);
  };
  await stale();
  await shoot(page, combo, `50b-fa20-units-stale-${tag}`, { keepScroll: true, check: stale });
}

// Scene 51 (FA-21 revenue recognition, FAMA-41): price 100,000 over three obligations (SSP 80,000 / 10,000 / 30,000) allocates 66,666.67 / 8,333.33 / 25,000.00; 90,000.00 received less 77,083.34 recognised leaves 12,916.66 (a contract liability). The answer quotes the four unformatted.
function fa21RevenueRecognition(args) {
  const figures = async (page, combo, tag) => {
    const allocated = page.locator("table.revenue-table tbody td:nth-child(4)");
    const text = (await allocated.allInnerTexts()).join(" ");
    for (const figure of ["66,666.67", "8,333.33", "25,000.00"]) must(money(figure).test(text), `${tag} FA-21 allocation column does not carry ${figure}: ${text}`);
    await mustBeOnScreen(page, page.locator('section[aria-labelledby="revenue-gap"]'), `${tag} FA-21 gap section`);
    await regionFigures('section[aria-labelledby="revenue-gap"]', "FA-21 gap", [money("12,916.66")])(page, combo, tag);
  };
  return calculatorInterpret(args, { id: "FA-21", figure: money("66,666.67"), explain: L.explainFa21, name: "51-fa21-revenue-recognition", answerFigure: [plain("66666.67"), plain("8333.33"), plain("25000.00"), plain("12916.66")], anchor: (page) => page.locator("table.revenue-table").first(), also: figures });
}

/** A row's ✦ is blocked when it carries aria-disabled="true" (InterpretButton `blocked`); the others may be pressed. */
async function mustBlocked(locator, blocked, what) {
  const value = await locator.getAttribute("aria-disabled");
  must((value === "true") === blocked, `${what}: aria-disabled is ${value}, expected ${blocked ? "true" : "absent"}`);
}

/** Sends from the open ✦ panel and waits for the demo answer. */
async function sendInterpretation(page, combo) {
  await page.getByRole("button", { name: L.interpretSend[combo.lang] }).click();
  await waitAnswer(page, combo);
}

// Scene 52 (AI-26): the seeded cash receipt on the events page; its detail has "✦ 解读这笔事件" beside the title and the privacy line. The answer quotes the amount 1000.00 and carries no withheld identifier.
async function eventInterpret({ page, combo, tag }) {
  await page.goto(`${base}/#/events?company=DEFAULT`);
  const ref = seeded.eventRef;
  const row = page.getByRole("table", { name: L.eventsTable[combo.lang], exact: true }).getByRole("row").filter({ has: page.getByRole("cell", { name: ref, exact: true }) });
  await row.getByRole("button", { name: L.eventView[combo.lang], exact: true }).click();
  const detail = page.locator("section.jv-detail").filter({ has: page.getByRole("heading", { name: new RegExp(`^${ref} · `, "u") }) });
  const opener = detail.getByRole("button", { name: `✦ ${L.eventOpen[combo.lang]}`, exact: true });
  const privacy = detail.getByText(L.privacy[combo.lang], { exact: true });
  await opener.waitFor();
  await privacy.waitFor();
  await opener.click();
  await sendInterpretation(page, combo);
  await revealTop(page, detail);
  await shootInterpretation(page, combo, `52-event-interpret-${tag}`, {
    withheld: [ref],
    anchor: async () => {
      await mustBeOnScreen(page, detail.locator("header").first(), `${tag} event detail header`);
      await mustBeOnScreen(page, opener, `${tag} event ✦ opener`);
      await mustBeOnScreen(page, privacy, `${tag} event privacy line`);
    },
    checkAnswer: (answer) => must(/(?<![\d.,])1000\.00(?!\d)/u.test(answer), `${tag} event answer does not quote the amount 1000.00: ${answer}`),
  });
}

// Scene 53 (AI-28): the JPY spot rate of one day has two versions (seed-docs.mjs: 5.00 then 5.10 per 100). v1's ✦ is opened; v2's ✦ must then be blocked and v1's not. The answer quotes 100 JPY and both rates.
async function fxRateInterpret({ page, combo, tag }) {
  await page.goto(`${base}/#/fx-rates?company=DEFAULT&type=spot&currency=${seeded.fxCurrency}`);
  const table = page.getByRole("table", { name: L.fxRatesTable[combo.lang], exact: true });
  await table.waitFor();
  const name = (version) => `✦ ${combo.lang === "zh" ? "解读" : "Explain"} ${seeded.fxFrom} v${version}`;
  const v1 = table.getByRole("button", { name: name(1), exact: true });
  const v2 = table.getByRole("button", { name: name(2), exact: true });
  const privacy = page.locator(".fx-interpret-privacy");
  await v1.waitFor();
  await privacy.waitFor();
  await mustBlocked(v1, false, `${tag} rate v1 before opening`);
  await mustBlocked(v2, false, `${tag} rate v2 before opening`);
  await v1.click();
  await sendInterpretation(page, combo);
  await revealTop(page, table);
  await shootInterpretation(page, combo, `53-fx-rate-interpret-${tag}`, {
    anchor: async () => {
      await mustBeOnScreen(page, privacy, `${tag} rate privacy line`);
      await mustBeOnScreen(page, table.getByRole("row").filter({ hasText: seeded.fxFrom }).first(), `${tag} rate version row`);
      await mustBlocked(v1, false, `${tag} rate v1 (the open row)`);
      await mustBlocked(v2, true, `${tag} rate v2 (another row)`);
    },
    checkAnswer: (answer) => {
      for (const quoted of ["100 JPY", "5.00000000", "5.10000000"]) must(answer.includes(quoted), `${tag} rate answer does not quote ${quoted}: ${answer}`);
    },
  });
}

// Scene 54 (AI-27): the chart of accounts of the teaching company; built-in account 1000 has "编辑" disabled but its ✦ enabled. After opening it, another row's ✦ is blocked.
async function accountInterpret({ page, combo, tag }) {
  await page.goto(`${base}/#/accounts?company=DEFAULT`);
  const table = page.getByRole("table", { name: L.accountsTable[combo.lang], exact: true });
  await table.waitFor();
  const code = seeded.builtinAccount;
  const other = seeded.otherAccount;
  const rowOf = (account) => table.getByRole("row").filter({ has: page.getByRole("cell", { name: account, exact: true }) });
  const opener = (account) => rowOf(account).getByRole("button", { name: combo.lang === "zh" ? `解读科目 ${account}` : `Explain account ${account}`, exact: true });
  const edit = rowOf(code).getByRole("button", { name: `${L.edit[combo.lang]} ${code}`, exact: true });
  const privacy = page.getByText(L.privacy[combo.lang], { exact: true }).first();
  await opener(code).waitFor();
  await privacy.waitFor();
  must(await edit.isDisabled(), `${tag} the built-in account ${code} has its edit button enabled in the teaching company`);
  await mustBlocked(opener(code), false, `${tag} account ${code} ✦ before opening`);
  await opener(code).click();
  await sendInterpretation(page, combo);
  await revealTop(page, table);
  await shootInterpretation(page, combo, `54-account-interpret-${tag}`, {
    anchor: async () => {
      await mustBeOnScreen(page, privacy, `${tag} account privacy line`);
      await mustBeOnScreen(page, rowOf(code).first(), `${tag} account ${code} row`);
      must(await edit.isDisabled(), `${tag} the built-in account ${code} edit button is not disabled`);
      await mustBlocked(opener(code), false, `${tag} account ${code} ✦ (the open row)`);
      await mustBlocked(opener(other), true, `${tag} account ${other} ✦ (another row)`);
    },
    checkAnswer: (answer) => must(answer.includes(code), `${tag} account answer does not name ${code}: ${answer}`),
  });
}

// ---- v0.39.0 scenes 55-58 (FAMA-42/43/44, AI-29). Selectors and labels are inferred from packages/web/src and need the gate-2 real-Chrome run (see scripts/README.md).

// Scene 55 (MA-17, FAMA-42): the sample's three methods for workshop 1 are 55,277.78 / 53,111.11 / 53,877.55, each column totalling 100,000.00. After interpreting, moving the power department (S2) up changes the step-down order: workshop 1 becomes 56,000.00 and the old answer carries the "inputs changed" hint (second shot, 55b).
async function ma17SupportAllocation(args) {
  const { page, combo, tag } = args;
  const table = page.locator("table.support-table");
  const figures = async () => {
    const text = await table.innerText();
    for (const figure of ["55,277.78", "53,111.11", "53,877.55", "100,000.00"]) must(money(figure).test(text), `${tag} MA-17 table does not carry ${figure}: ${text}`);
  };
  await calculatorInterpret(args, { id: "MA-17", figure: money("55,277.78"), explain: L.explainMa17, name: "55-ma17-support-allocation", answerFigure: [plain("55277.78"), plain("53111.11"), plain("53877.55")], anchor: () => table, also: async () => figures() });
  await page.getByRole("button", { name: L.moveUpS2[combo.lang] }).click();
  const hint = page.getByText(L.staleInput[combo.lang], { exact: true });
  await hint.waitFor();
  const stale = async () => {
    await revealTop(page, table);
    must(money("56,000.00").test(await table.innerText()), `${tag} MA-17 step-down column does not show 56,000.00 after moving S2 up`);
    await mustBeOnScreen(page, hint, `${tag} MA-17 stale hint`);
    await mustBeOnScreen(page, page.locator(".ai-interpret article.ai-result .ai-interpret-answer"), `${tag} MA-17 old answer`);
  };
  await stale();
  await shoot(page, combo, `55b-ma17-reordered-stale-${tag}`, { keepScroll: true, check: stale });
}

// Scene 56 (AI-29): the dimensions page lists the two seeded dimensions (DEPT, COST), each row with its own ✦. After DEPT's panel is opened and answered, COST's ✦ is blocked and says "先收起当前解读"; DEPT's is not.
async function dimensionInterpret({ page, combo, tag }) {
  await page.goto(`${base}/#/dimensions?company=DEFAULT`);
  const [first, second] = seeded.dimensions;
  const opener = (code) => page.getByRole("button", { name: combo.lang === "zh" ? `解读 ${code}` : `Explain ${code}`, exact: true });
  await opener(first).waitFor();
  await opener(second).waitFor();
  await mustBlocked(opener(first), false, `${tag} ${first} ✦ before opening`);
  await mustBlocked(opener(second), false, `${tag} ${second} ✦ before opening`);
  await opener(first).click();
  await sendInterpretation(page, combo);
  const row = page.getByRole("row").filter({ has: page.getByRole("cell", { name: first, exact: true }) });
  await revealTop(page, row.first());
  await shootInterpretation(page, combo, `56-dimension-interpret-${tag}`, {
    anchor: async () => {
      await mustBeOnScreen(page, opener(first), `${tag} ${first} ✦ (the open row)`);
      await mustBeOnScreen(page, opener(second), `${tag} ${second} ✦ (another row)`);
      await mustBlocked(opener(first), false, `${tag} ${first} ✦ (the open row)`);
      await mustBlocked(opener(second), true, `${tag} ${second} ✦ (another row)`);
      const reason = await opener(second).getAttribute("title");
      must(reason === L.collapseFirst[combo.lang], `${tag} ${second} ✦ title is not the "collapse the open interpretation first" reason: ${reason}`);
    },
    checkAnswer: (answer) => must(answer.includes(first), `${tag} dimension answer does not name ${first}: ${answer}`),
  });
}

// Scene 57 (FA-22, FAMA-43): the sample's year-1 expense 590,000.00, impairment 70,000.00 in year 3 and re-amortisation 110,344.83 in year 4. Then the capitalised spending is emptied and the impairment test ticked: the page says nothing is capitalised (second shot, 57b).
async function fa22IntangibleAssets(args) {
  const { page, combo, tag } = args;
  const body = page.locator(".intangible-results-body");
  // The whole results body is 992 px tall (real Chrome), more than the viewport: the shot anchors on the schedule table (year 4 and the impairment); 590,000.00 is asserted in the body text.
  const schedule = page.locator('table[aria-labelledby="intangible-schedule"]');
  const figures = async () => {
    const text = await body.innerText();
    for (const figure of ["590,000.00", "70,000.00", "110,344.83"]) must(money(figure).test(text), `${tag} FA-22 results do not carry ${figure}: ${text}`);
  };
  await calculatorInterpret(args, { id: "FA-22", figure: money("110,344.83"), explain: L.explainFa22, name: "57-fa22-intangible-assets", answerFigure: [plain("590000.00"), plain("70000.00"), plain("110344.83")], anchor: () => schedule, also: async () => figures() });
  await page.getByLabel(L.capitalisedField[combo.lang], { exact: true }).fill("0.00");
  const tick = page.getByRole("checkbox", { name: L.testedTick[combo.lang] });
  if (!(await tick.isChecked())) await tick.check();
  const issue = page.getByRole("alert").filter({ hasText: L.impairmentWithoutAsset[combo.lang] }).first();
  await issue.waitFor();
  const shown = async () => {
    await revealTop(page, issue);
    await mustBeOnScreen(page, issue, `${tag} FA-22 "nothing capitalised" prompt`);
  };
  await shown();
  await shoot(page, combo, `57b-fa22-no-asset-impairment-${tag}`, { keepScroll: true, check: shown });
}

// Scene 58 (MA-18, FAMA-44): the sample's three allocation methods give product A 72,000.00 / 80,000.00 / 83,636.36, and processing A further adds 18,000.00. The answer quotes those figures.
function ma18JointProducts(args) {
  const { page, tag } = args;
  const table = page.locator("table.joint-table").first();
  const decisions = page.locator('table[aria-labelledby="joint-decisions"]');
  const figures = async () => {
    const text = await table.innerText();
    for (const figure of ["72,000.00", "80,000.00", "83,636.36"]) must(money(figure).test(text), `${tag} MA-18 allocation table does not carry ${figure}: ${text}`);
    await mustBeOnScreen(page, decisions, `${tag} MA-18 decisions table`);
    must(money("18,000.00").test(await decisions.innerText()), `${tag} MA-18 decisions table does not carry the increment 18,000.00`);
  };
  return calculatorInterpret(args, { id: "MA-18", figure: money("83,636.36"), explain: L.explainMa18, name: "58-ma18-joint-products", answerFigure: [plain("72000.00"), plain("80000.00"), plain("83636.36"), plain("18000.00")], anchor: () => table, also: async () => figures() });
}

// ---- v0.40.0 scenes 59-65: selectors, labels and figures from packages/web/src, the web tests and the core textbook samples; proven only by the gate-2 real-browser rehearsal ----

// Scene 59 (FA-23, FAMA-48): weighted average shares 11,500,000.00, basic EPS 1.00, diluted EPS 0.88; then the profit is changed and the page shows the stale hint (59b) beside the old answer.
async function fa23EarningsPerShare(args) {
  const { page, combo, tag } = args;
  const tables = page.locator(".eps-table");
  const figures = regionFigures(".eps-table", "FA-23 result tables", [money("11,500,000.00"), money("1.00"), money("0.88")], { every: true });
  await calculatorInterpret(args, { id: "FA-23", figure: money("11,500,000.00"), explain: L.explainFa23, name: "59-fa23-earnings-per-share", route: /^#\/earnings-per-share(\?|$)/u, answerFigure: [plain("11500000.00"), /(?<![\d.,])1\.00(?!\d|[.,]\d)/u, plain("0.88")], anchor: () => tables.first(), also: figures });
  await page.locator("#eps-profit").fill("12200000.00");
  const hint = page.getByText(L.staleInput[combo.lang], { exact: true });
  await hint.waitFor();
  const stale = async () => {
    await revealTop(page, tables.first());
    await mustBeOnScreen(page, hint, `${tag} FA-23 stale hint`);
    await mustBeOnScreen(page, page.locator(".ai-interpret article.ai-result .ai-interpret-answer"), `${tag} FA-23 old answer`);
  };
  await stale();
  await shoot(page, combo, `59b-fa23-eps-stale-${tag}`, { keepScroll: true, check: stale });
}

// Scene 60 (MA-19, FAMA-47): Q2 borrows 150,000.00, the year's interest is 3,400.00 and year-end cash is 111,600.00; the answer quotes the borrowing and the year-end cash (the interest total is a page figure only).
function ma19CashBudget(args) {
  const figures = regionFigures(".cash-table", "MA-19 quarterly tables", [money("150,000.00"), money("3,400.00"), money("111,600.00")], { every: true });
  return calculatorInterpret(args, { id: "MA-19", figure: money("111,600.00"), explain: L.explainMa19, name: "60-ma19-cash-budget", route: /^#\/management\/cash-budget(\?|$)/u, answerFigure: [plain("150000.00"), plain("111600.00")], anchor: (page) => page.locator(".cash-table").first(), also: figures });
}

// Scene 61 (FA-24, FAMA-51): best estimate 105,000.00, carrying amount 100,000.00, first year's interest 5,000.00 and reimbursement asset 30,000.00. The results body is taller than the viewport: the shot anchors on the first table and the other figures are asserted in the body text.
function fa24Provisions(args) {
  const figures = regionFigures(".prov-results-body", "FA-24 results", ["105,000.00", "100,000.00", "5,000.00", "30,000.00"].map(money));
  return calculatorInterpret(args, { id: "FA-24", figure: money("105,000.00"), explain: L.explainFa24, name: "61-fa24-provisions", route: /^#\/provisions(\?|$)/u, answerFigure: ["105000.00", "100000.00", "5000.00", "30000.00"].map(plain), anchor: (page) => page.locator(".prov-table").first(), also: figures });
}

// Scene 62 (MA-20, FAMA-49): Q 600 with total 2,520.00, the custom lot 400 (preloaded by the sample) at 2,720.00, 200.00 more, and reorder point 80.
function ma20EconomicOrderQuantity(args) {
  const costs = regionFigures(".eoq-costs-table", "MA-20 cost table", [money("2,520.00"), money("2,720.00"), money("200.00")]);
  const reorder = regionFigures(".eoq-table", "MA-20 tables", [new RegExp(`(?:${L.reorderPoint.zh}|${L.reorderPoint.en.replace(/[()]/gu, "\\$&")})\\s+80(?![\\d.,])`, "u")], { every: true });
  const answerFigure = [/经济订货量 600 件|Order 600 units at a time/u, plain("2520.00"), plain("2720.00"), plain("200.00"), /再订货点 80 件|reorder point is 80(?!\d|[.,]\d)/u];
  return calculatorInterpret(args, { id: "MA-20", figure: money("2,520.00"), explain: L.explainMa20, name: "62-ma20-economic-order-quantity", route: /^#\/management\/economic-order-quantity(\?|$)/u, answerFigure, anchor: (page) => page.locator(".eoq-costs-table").first(), also: allOf(costs, reorder) });
}

// Scene 63 (FA-25, FAMA-50): 8 capitalised months, specific 76,250.00, general 48,166.67, total capitalised 124,416.67 and expensed 331,833.33. The shot anchors on the totals table; the rest is asserted in the results body.
function fa25BorrowingCosts(args) {
  const figures = regionFigures(".bc-results-body", "FA-25 results", [...["76,250.00", "48,166.67", "124,416.67", "331,833.33"].map(money), /(?<![\d.,])8 (?:个月|months)/u]);
  return calculatorInterpret(args, { id: "FA-25", figure: money("124,416.67"), explain: L.explainFa25, name: "63-fa25-borrowing-costs", route: /^#\/borrowing-costs(\?|$)/u, answerFigure: ["76250.00", "48166.67", "124416.67", "331833.33"].map(plain), anchor: (page) => page.locator('table[aria-labelledby="bc-totals-table"]'), also: figures });
}

// Scene 64 (AUDIT-03 spot check 1, FA-9 netOffset): item 甲 (cost 100,000.00, selling price 90,000.00, no allowance) provides 10,000.00 and item 乙 (cost and price 100,000.00, allowance 10,000.00) reverses 10,000.00, so the totals need no adjustment while each item has an entry. The page must not say "no entry" and the answer must give the offset sentence, not "nothing is adjusted".
async function fa9NetOffset({ page, combo, tag }) {
  await page.goto(`${base}/#/inventory-write-down?company=DEFAULT`);
  // Deep link: this scene does not prove the user's navigation path to the page, only the page and answer once there.
  await recordArrival(page, tag, "FA-9", "deep link (page.goto of the target URL; not a navigation-path evidence)", /^#\/inventory-write-down(\?|$)/u);
  const rows = [
    { label: "甲", cost: "100000.00", sellingPrice: "90000.00", costToComplete: "0.00", sellingCosts: "0.00", existingAllowance: "0.00" },
    { label: "乙", cost: "100000.00", sellingPrice: "100000.00", costToComplete: "0.00", sellingCosts: "0.00", existingAllowance: "10000.00" },
  ];
  await page.locator("table.write-down-inputs-table").waitFor();
  for (const [index, row] of rows.entries()) {
    if (index > 0) await page.getByRole("button", { name: L.addItemRow[combo.lang], exact: true }).click();
    for (const [field, value] of Object.entries(row)) await page.locator(`#write-down-${index + 1}-${field}`).fill(value);
  }
  const items = page.locator(".inventory-write-down-items");
  await items.waitFor();
  const none = L.noAdjustment[combo.lang];
  const shown = async () => {
    await revealTop(page, items);
    await mustBeOnScreen(page, items, `${tag} FA-9 item table`);
    const text = await page.locator("main").innerText();
    must(text.includes(`${L.provisionWord[combo.lang]} 10,000.00`), `${tag} FA-9 item 甲 does not show its provision 10,000.00`);
    must(text.includes(`${L.reversalWord[combo.lang]} 10,000.00`), `${tag} FA-9 item 乙 does not show its reversal 10,000.00`);
    must((await page.locator(".write-down-totals").innerText()).includes(none), `${tag} FA-9 totals do not say that no adjustment is needed`);
    must(!text.includes(L.journalNone[combo.lang]), `${tag} FA-9 page says there is no entry although each item has one`);
  };
  await shown();
  await page.getByRole("button", { name: L.explain9Wd[combo.lang] }).click();
  await sendInterpretation(page, combo);
  const offset = combo.lang === "zh" ? "各项的计提与转回相互抵消，合计净额为 0，但仍需逐项作分录。" : "Item provisions and reversals offset, so the net total is 0, but each item still needs its entry.";
  const quoted = async () => {
    await shown();
    const now = await answerText(page);
    must(now.includes(offset), `${tag} FA-9 answer does not say the provisions and reversals offset: ${now}`);
    must(!/本期无需调整|nothing is adjusted/iu.test(now), `${tag} FA-9 answer still says nothing is adjusted: ${now}`);
  };
  await quoted();
  log.push({ step: `${tag} FA-9 net offset answer`, answer: await answerText(page) });
  await shoot(page, combo, `64-fa9-net-offset-${tag}`, { check: quoted });
}

// Scene 65 (AUDIT-03 spot check 2, MA-19 without borrowing): Q2 capital spending 0.00 leaves cash above the minimum all year (year-end cash 415,000.00). The page says nothing is repaid and no loan is owed, never "every loan is repaid"; the answer says nothing needs to be borrowed and carries no borrowing, repayment or all-repaid sentence.
async function ma19NoBorrowing({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "MA-19");
  await recordArrival(page, tag, "MA-19", `catalogue link "${L.open[combo.lang]} MA-19" clicked`, /^#\/management\/cash-budget(\?|$)/u);
  const table = page.locator(".cash-table").first();
  await table.waitFor();
  await page.locator("#cash-capitalSpending-1").fill("0.00");
  await page.getByText(L.noLoan[combo.lang], { exact: true }).waitFor();
  const borrowing = /季初借入|borrows [\d.]+ at the start|融资前余额低于最低现金余额|Below the minimum of/u;
  const repayment = /季末先还最早的借款|Repaid at quarter end|借款已全部还清|Every loan is repaid by year end/u;
  const shown = async () => {
    await revealTop(page, table);
    await mustBeOnScreen(page, table, `${tag} MA-19 quarterly table`);
    const text = await page.locator("main").innerText();
    for (const note of [L.noRepayment, L.noLoan]) must(text.includes(note[combo.lang]), `${tag} MA-19 page does not say "${note[combo.lang]}"`);
    must(money("415,000.00").test(text), `${tag} MA-19 page does not show the year-end cash 415,000.00`);
    must(!text.includes(L.allRepaidNote[combo.lang]), `${tag} MA-19 page says every loan is repaid although none was taken`);
    must(!/还第 \d+ 季借款|repays [\d,.]+ of the Q\d loan/u.test(text), `${tag} MA-19 page lists a loan repayment`);
  };
  await shown();
  await page.getByRole("button", { name: new RegExp(L.explainMa19[combo.lang], "u") }).click();
  await sendInterpretation(page, combo);
  const quoted = async () => {
    await shown();
    const now = await answerText(page);
    must(combo.lang === "zh" ? now.includes("全年无需借款。") : now.includes("Nothing needs to be borrowed this year."), `${tag} MA-19 answer does not say nothing needs to be borrowed: ${now}`);
    must(plain("415000.00").test(now), `${tag} MA-19 answer does not quote the year-end cash 415000.00: ${now}`);
    // The fixed "principles" paragraph names borrowing and repayment in general; only the claim part is checked.
    const claim = now.replace(/(?:会计原理|Accounting principles?)[:：][^\n]*/gu, "");
    must(!borrowing.test(claim), `${tag} MA-19 answer talks of borrowing: ${now}`);
    must(!repayment.test(claim), `${tag} MA-19 answer talks of repayment or all loans repaid: ${now}`);
  };
  await quoted();
  log.push({ step: `${tag} MA-19 no-borrowing answer`, answer: await answerText(page) });
  await shoot(page, combo, `65-ma19-no-borrowing-${tag}`, { check: quoted });
}

// ---- v0.41.0 scenes 66-70: selectors, labels and figures from packages/web/src (high-low, trade-master, ai-interpret), the web tests and infra demo-ai-high-low.ts / demo-ai-trade-config*.ts; proven only by the gate-2 real-browser rehearsal ----

// Scene 66 (MA-21, FAMA-51): sample opened from the catalogue link. High point period 4 (7,000 / 21,000.00), low point period 3 (3,000 / 12,600.00), b 2.1000, a 6,300.00, y0 at forecast 6,500 = 19,950.00; the answer quotes b, a and y0 unformatted. Then the forecast is changed to 8,000 and the page shows the stale hint (66b) beside the old answer.
async function ma21HighLow(args) {
  const { page, combo, tag } = args;
  const points = page.locator('table[aria-labelledby="hl-points-table"]');
  const figures = async () => {
    const text = await page.locator(".hl-results-body").innerText();
    for (const figure of ["21,000.00", "12,600.00", "2.1000", "6,300.00", "19,950.00"]) must(text.includes(figure), `${tag} MA-21 results do not carry ${figure}: ${text}`);
  };
  await calculatorInterpret(args, { id: "MA-21", figure: money("21,000.00"), explain: L.explainMa21, name: "66-ma21-high-low", route: /^#\/management\/high-low(\?|$)/u, answerFigure: [plain("2.1000"), plain("6300.00"), plain("19950.00")], anchor: () => points, also: async () => figures() });
  await page.locator("#hl-forecast").fill("8000");
  const hint = page.getByText(L.staleInput[combo.lang], { exact: true });
  await hint.waitFor();
  const forecast = page.locator("#hl-forecast");
  const stale = async () => {
    await mustBeOnScreen(page, points, `${tag} MA-21 points table`);
    await mustBeOnScreen(page, forecast, `${tag} MA-21 forecast field`);
    const held = (await forecast.inputValue()).trim();
    must(/^8,?000(?:\.00)?$/u.test(held), `${tag} MA-21 forecast field holds ${held}, expected 8000`);
    await mustBeOnScreen(page, hint, `${tag} MA-21 stale hint`);
    await mustBeOnScreen(page, page.locator(".ai-interpret article.ai-result .ai-interpret-answer"), `${tag} MA-21 old answer`);
  };
  await revealTop(page, points);
  await stale();
  await shoot(page, combo, `66b-ma21-high-low-stale-${tag}`, { keepScroll: true, check: stale });
}

// Scene 67 (MA-21 tie): the sample's ✦ is opened and answered first (the demo-AI badge is in its panel), then period 1's activity is set to 7,000, equal to period 4's. The page names the two tied periods, shows no result tables and marks the open answer stale; the panel stays open (FAMA-42: a tie blocks only a closed ✦).
async function ma21Tie({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "MA-21");
  await page.getByRole("button", { name: new RegExp(L.explainMa21[combo.lang], "u") }).click();
  await sendInterpretation(page, combo);
  await page.locator("#hl-rows-0-activity").fill("7000");
  const tie = page.locator(".hl-tie");
  await tie.waitFor();
  const hint = page.getByText(L.staleInput[combo.lang], { exact: true });
  await hint.waitFor();
  const answer = page.locator(".ai-interpret article.ai-result .ai-interpret-answer");
  const star = page.getByRole("button", { name: new RegExp(L.explainMa21[combo.lang], "u") });
  const check = async () => {
    await mustBeOnScreen(page, tie, `${tag} MA-21 tie note`);
    const note = await tie.innerText();
    must(combo.lang === "zh" ? /第 1、4 期业务量并列最高。/u.test(note) : /Periods 1, 4 share the highest activity\./u.test(note), `${tag} MA-21 tie note does not name periods 1 and 4: ${note}`);
    must((await page.locator("table.hl-table").count()) === 0, `${tag} MA-21 still shows result tables while tied`);
    await mustBeOnScreen(page, star, `${tag} MA-21 ✦`);
    await mustBeOnScreen(page, hint, `${tag} MA-21 stale hint`);
    await mustBeOnScreen(page, answer, `${tag} MA-21 old answer`);
  };
  // The tie note sits below the form: like the catalogue, this scene (its own browser context) sizes the viewport to the note and the answer panel.
  await page.evaluate(() => window.scrollTo(0, 0));
  let bottom = 0;
  for (const part of [tie, answer]) {
    const box = await part.boundingBox();
    must(box !== null, `${tag} MA-21 scene part has no box`);
    bottom = Math.max(bottom, Math.ceil(box.y + box.height));
  }
  await page.setViewportSize({ width: WIDTH, height: Math.max(HEIGHT, bottom + 60) });
  await page.evaluate(() => window.scrollTo(0, 0));
  await check();
  log.push({ step: `${tag} MA-21 tie`, note: await tie.innerText(), answer: await answerText(page) });
  await shoot(page, combo, `67-ma21-tie-${tag}`, { check });
}

// ---- v0.42.0 scenes 71-75: selectors, labels and figures from packages/web/src (sales-mix, government-grant, deferred-tax), design/tasks/FAMA-52/53/FA11-SIGN and infra demo-ai-sales-mix.ts / demo-ai-government-grant.ts / demo-ai-deferred-tax.ts; proven only by the gate-2 real-browser rehearsal ----


// Scene 71 (MA-22, FAMA-53): the sample (F 147,000.00, T 49,000.00; products 100/60 x2, 80/50 x3, 50/35 x5): W 245.00, S 690.00, ratio 35.51%, break-even 600.00 mix units and 414,000.00, target 800.00 and 552,000.00. The answer quotes the unformatted W, S and ratio. Scene 71b: F is changed to the valid 147001.00; the page shows the stale hint and keeps the old answer; the changed field, the table, the hint and the answer are all on screen.
async function ma22SalesMix(args) {
  const { page, combo, tag } = args;
  const mix = salesMixTable(page);
  const figures = async () => {
    const text = await mix.innerText();
    for (const figure of ["245.00", "690.00", "35.51", "600.00", "414,000.00", "800.00", "552,000.00"]) must(text.includes(figure), `${tag} MA-22 mix table does not carry ${figure}: ${text}`);
    const products = await salesMixProducts(page).innerText();
    for (const figure of ["1,200.00", "1,800.00", "3,000.00"]) must(products.includes(figure), `${tag} MA-22 products table does not carry the break-even units ${figure}: ${products}`);
  };
  await calculatorInterpret(args, { id: "MA-22", figure: money("245.00"), explain: L.explainSalesMix, name: "71-ma22-sales-mix", route: SALES_MIX_ROUTE, answerFigure: [plain("245.00"), plain("690.00"), plain("35.51")], anchor: () => mix, also: async () => figures(), still: true });
  const field = page.locator("#sm-fixedCosts");
  await field.fill("147001.00");
  const hint = page.getByText(L.staleInput[combo.lang], { exact: true });
  await hint.waitFor();
  const stale = async () => {
    await mustBeOnScreen(page, field, `${tag} MA-22 fixed costs field`);
    await mustBeOnScreen(page, mix, `${tag} MA-22 mix table`);
    await mustBeOnScreen(page, hint, `${tag} MA-22 stale hint`);
    await mustBeOnScreen(page, oldAnswer(page), `${tag} MA-22 old answer`);
    must(/147,?001(?:\.00)?/u.test(await field.inputValue()), `${tag} MA-22 fixed costs field does not hold 147001.00`);
  };
  // The field sits above the products table: like scene 67, this scene (its own browser context) sizes the viewport to the field, the mix table and the answer.
  await page.evaluate(() => window.scrollTo(0, 0));
  let bottom = 0;
  for (const part of [field, mix, oldAnswer(page)]) {
    const box = await part.boundingBox();
    must(box !== null, `${tag} MA-22 scene part has no box`);
    bottom = Math.max(bottom, Math.ceil(box.y + box.height));
  }
  await page.setViewportSize({ width: WIDTH, height: Math.max(HEIGHT, bottom + 60) });
  await page.evaluate(() => window.scrollTo(0, 0));
  await stale();
  log.push({ step: `${tag} MA-22 stale`, hint: await hint.innerText() });
  await shoot(page, combo, `71b-ma22-sales-mix-stale-${tag}`, { keepScroll: true, check: stale });
}

// Scene 72 (MA-22, FAMA-53 W <= 0, task book case 5): product C's unit variable cost 86.00 gives cm -36.00 and W -10.00. The page shows no break-even or target numbers; the open ✦ still answers, quoting W.
async function ma22NotPositive({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "MA-22");
  await recordArrival(page, tag, "MA-22", `catalogue link "${L.open[combo.lang]} MA-22" clicked`, SALES_MIX_ROUTE);
  await page.locator("#sm-products-2-variableCost").fill("86.00");
  const mix = salesMixTable(page);
  await mix.waitFor();
  const notes = page.locator("p.sm-note");
  const loss = /卖得越多亏得越多|the more is sold the bigger the loss/u;
  const shown = async () => {
    await mustBeOnScreen(page, mix, `${tag} MA-22 mix table`);
    const text = await mix.innerText();
    must(MINUS("10.00").test(text), `${tag} MA-22 mix table does not show W -10.00: ${text}`);
    must(!/保本组合单位|保本销售额|目标组合单位|目标销售额|Break-even mix units|Break-even revenue|Target mix units|Target revenue/u.test(text), `${tag} MA-22 W <= 0 page still has break-even or target rows: ${text}`);
    must(!/保本量|目标销售量|Break-even units|Target units/u.test(await salesMixProducts(page).innerText()), `${tag} MA-22 W <= 0 products table still has break-even or target units`);
    must(MINUS("36.00").test(await salesMixProducts(page).innerText()), `${tag} MA-22 products table does not show cm -36.00`);
    must(loss.test((await notes.allInnerTexts()).join("\n")), `${tag} MA-22 growing-loss note is missing`);
    await mustBeOnScreen(page, notes.filter({ hasText: loss }), `${tag} MA-22 growing-loss note`);
  };
  await revealTop(page, mix);
  await shown();
  await page.getByRole("button", { name: new RegExp(L.explainSalesMix[combo.lang], "u") }).click();
  await sendInterpretation(page, combo);
  const quoted = async () => {
    await shown();
    await mustBeOnScreen(page, oldAnswer(page), `${tag} MA-22 answer`);
    const now = await answerText(page);
    must(MINUS("10.00").test(now) || /(?<![\d.,])[-\u2212]10(?![\d.,])/u.test(now), `${tag} MA-22 answer does not quote W -10.00: ${now}`);
  };
  log.push({ step: `${tag} MA-22 not-positive answer`, answer: await answerText(page) });
  await revealTop(page, mix);
  await quoted();
  await shoot(page, combo, `72-ma22-not-positive-${tag}`, { keepScroll: true, check: quoted });
}

// Scene 73 (FA-26, FAMA-52): the sample (C 1,200,000.00, R 0, n 10, G 600,000.00): year 1 gross depreciation 120,000.00, release 60,000.00, net effect 60,000.00, net-method depreciation 60,000.00; the totals row 1,200,000.00 / 600,000.00. The answer quotes year 1 unformatted.
function fa26Grant(args) {
  const schedule = (page) => page.locator('table[aria-labelledby="gg-schedule"]');
  const rows = async (page, _combo, tag) => {
    must((await schedule(page).locator("tbody tr").count()) === 10, `${tag} FA-26 sample schedule is not 10 rows`);
    const foot = await schedule(page).locator("tfoot").innerText();
    for (const figure of ["1,200,000.00", "600,000.00"]) must(foot.includes(figure), `${tag} FA-26 totals row does not carry ${figure}: ${foot}`);
  };
  return calculatorInterpret(args, { id: "FA-26", figure: money("120,000.00"), explain: L.explainGrant, name: "73-fa26-grant", route: GRANT_ROUTE, answerFigure: [plain("120000.00"), plain("60000.00")], anchor: (page) => schedule(page), also: rows, still: true });
}

// Scene 74 (FA-26, task book case 10, the widest input): C 999,999,999.99, G 999,999,999.98, n 50. Three separate checks: 50 rendered rows (a count, not on one screen), the year-26 row label on screen and its amounts bound to their column headers (gross depreciation 19,999,999.99, release 20,000,000.00, net effect -0.01, net-method depreciation 0.00), and the three notes: the effect and the gross-negative note are the two rounding notes, the coverage note is the third and says nothing of rounding. 74a shoots the answer alone (it renders below the 50-row table, so it cannot share a frame with year 26), 74 the year-26 row and amounts, 74b the notes with the answer, 74c (only when the table overflows its wrap) the header row scrolled to the last column with the final header inside the wrapper, 74d (with every 74c) the year-26 row scrolled to the last column, both named ...-${tag}-scrolled, 74d anchored on the year-26 row (the 25 rows above it are taller than the viewport, so the header cannot share the frame): the clipped amount cells are asserted inside the wrapper and viewport with their values (TEMPLATE 28).
async function fa26Widest({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "FA-26");
  await recordArrival(page, tag, "FA-26", `catalogue link "${L.open[combo.lang]} FA-26" clicked`, GRANT_ROUTE);
  await page.locator("#gg-cost").fill("999999999.99");
  await page.locator("#gg-grant").fill("999999999.98");
  await page.locator("#gg-life").fill("50");
  const schedule = page.locator('table[aria-labelledby="gg-schedule"]');
  const rows = schedule.locator("tbody tr");
  const deadline = Date.now() + WAIT_MS;
  while ((await rows.count()) !== 50 && Date.now() < deadline) await page.waitForTimeout(100);
  must((await rows.count()) === 50, `${tag} FA-26 widest case renders ${await rows.count()} rows, expected 50`);
  const year26 = rows.nth(25);
  const notes = page.locator(".gg-results-body p.gg-note");
  const wrap = page.locator(".gg-results-body .grid-wrap");
  const rendered = async () => {
    must((await rows.count()) === 50, `${tag} FA-26 widest case does not render 50 rows`);
  };
  const headers = schedule.locator("thead th");
  const cell = (at) => year26.locator("th,td").nth(at);
  const columns = [
    [1, /^(?:总额法折旧|Gross-method depreciation)$/u, /^19,999,999\.99$/u, "gross depreciation"],
    [2, /^(?:递延收益摊销|Deferred income released)$/u, /^20,000,000\.00$/u, "release"],
    [3, /^(?:总额法净影响|Gross-method net effect)$/u, /^[-\u2212]0\.01$/u, "gross-method net effect"],
    [4, /^(?:净额法折旧|Net-method depreciation)$/u, /^0\.00$/u, "net-method depreciation"],
  ];
  const rowShown = async () => {
    await rendered();
    // Only the row label must be on screen here; a clipped amount cell is evidenced by the scrolled shot (74c, TEMPLATE 28).
    await mustBeOnScreen(page, cell(0), `${tag} FA-26 year-26 label`, wrap);
    must(/^(?:第 26 年|Year 26)$/u.test((await cell(0).innerText()).trim()), `${tag} FA-26 row 26 is not year 26`);
    for (const [at, label, value, what] of columns) {
      const header = (await headers.nth(at).innerText()).trim();
      must(label.test(header), `${tag} FA-26 column ${at} is "${header}", expected the ${what} column`);
      const text = (await cell(at).innerText()).trim();
      must(value.test(text), `${tag} FA-26 year-26 ${what} is "${text}"`);
    }
  };
  const notesShown = async () => {
    await rendered();
    must((await notes.count()) === 3, `${tag} FA-26 widest case shows ${await notes.count()} notes, expected 3`);
    for (const at of [0, 1, 2]) await mustBeOnScreen(page, notes.nth(at), `${tag} FA-26 note ${at + 1}`);
    const [effect, negative, coverage] = await notes.allInnerTexts();
    const language = combo.lang;
    must(language === "zh" ? /第 13 年起有 4 年相差/u.test(effect) : /in 4 years from year 13/u.test(effect), `${tag} FA-26 effect note is not the rounding note (year 13, 4 years): ${effect}`);
    must(language === "zh" ? /总额法第 26 年起有 1 年摊销比折旧多 0\.01 元/u.test(negative) : /in 1 year from year 26/u.test(negative), `${tag} FA-26 gross-negative note is not the year-26 rounding note: ${negative}`);
    must(language === "zh" ? /净额法按扣除补助后的 [\d,.]+ 计提折旧/u.test(coverage) : /The net method depreciates the [\d,.]+ left after deducting the grant/u.test(coverage), `${tag} FA-26 coverage note is not the partial-coverage note: ${coverage}`);
    must(!/舍入|rounded|rounding/u.test(coverage), `${tag} FA-26 coverage note talks of rounding: ${coverage}`);
  };
  await revealTop(page, year26);
  await rowShown();
  await page.getByRole("button", { name: new RegExp(L.explainGrant[combo.lang], "u") }).click();
  await sendInterpretation(page, combo);
  const quoted = async (shown) => {
    await shown();
    const now = await answerText(page);
    must(plain("20000000.00").test(now) || plain("19999999.99").test(now), `${tag} FA-26 answer does not quote the widest-case figures: ${now}`);
    await mustBeOnScreen(page, oldAnswer(page), `${tag} FA-26 answer`);
  };
  // The answer renders below the 50-row table, so it cannot share a frame with year 26: 74a asserts the answer, then 74 brings the year-26 row back.
  const answerShown = async () => {
    await rendered();
    const now = await answerText(page);
    must(plain("20000000.00").test(now) || plain("19999999.99").test(now), `${tag} FA-26 answer does not quote the widest-case figures: ${now}`);
    await mustBeOnScreen(page, oldAnswer(page), `${tag} FA-26 answer`);
  };
  await revealTop(page, oldAnswer(page));
  await answerShown();
  log.push({ step: `${tag} FA-26 widest answer`, answer: await answerText(page), rows: await rows.count(), year26: await year26.innerText(), notes: await notes.allInnerTexts() });
  await shoot(page, combo, `74a-fa26-widest-answer-${tag}`, { keepScroll: true, check: answerShown });
  await revealTop(page, year26);
  await rowShown();
  // Amount cells clipped by the wrap are evidenced in 74c; every other one is asserted inside the viewport for the 74 shot itself.
  const seen = async (at) => {
    try {
      await mustBeOnScreen(page, cell(at), `${tag} FA-26 year-26 cell ${at}`, wrap);
      return true;
    } catch {
      return false;
    }
  };
  const clipped = [];
  for (const [at] of columns) if (!(await seen(at))) clipped.push(at);
  const amountsShown = async () => {
    await rowShown();
    for (const [at] of columns) if (!clipped.includes(at)) await mustBeOnScreen(page, cell(at), `${tag} FA-26 year-26 cell ${at}`, wrap);
  };
  await shoot(page, combo, `74-fa26-widest-${tag}`, { keepScroll: true, check: amountsShown });
  await revealTop(page, notes.first());
  await quoted(notesShown);
  await shoot(page, combo, `74b-fa26-widest-notes-${tag}`, { keepScroll: true, check: () => quoted(notesShown) });
  const overflows = await wrap.evaluate((element) => element.scrollWidth > element.clientWidth);
  must(overflows || clipped.length === 0, `${tag} FA-26 year-26 cells ${clipped} are clipped but the wrap does not overflow`);
  if (overflows) {
    // TEMPLATE 28: a scrolled supplement with the final header inside the wrap. The 25 rows above year 26 are taller than the viewport, so the amounts need a frame of their own (74d).
    await revealTop(page, schedule.locator("thead"));
    await wrap.evaluate((element) => {
      element.scrollLeft = element.scrollWidth;
    });
    await page.waitForTimeout(200);
    const headerAtEnd = async () => {
      await mustBeOnScreen(page, headers.last(), `${tag} FA-26 last column header (scrolled)`, wrap);
    };
    await headerAtEnd();
    await shoot(page, combo, `74c-fa26-widest-${tag}-scrolled`, { keepScroll: true, check: headerAtEnd });
    {
      await revealTop(page, year26);
      await wrap.evaluate((element) => {
        element.scrollLeft = element.scrollWidth;
      });
      await page.waitForTimeout(200);
      const targets = clipped.length > 0 ? clipped : [columns[columns.length - 1][0]];
      const amountsAtEnd = async () => {
        for (const at of targets) {
          await mustBeOnScreen(page, cell(at), `${tag} FA-26 year-26 cell ${at} (scrolled)`, wrap);
          const [, , value, what] = columns.find(([column]) => column === at);
          const text = (await cell(at).innerText()).trim();
          must(value.test(text), `${tag} FA-26 scrolled year-26 ${what} is "${text}"`);
        }
      };
      await amountsAtEnd();
      await shoot(page, combo, `74d-fa26-widest-amounts-${tag}-scrolled`, { keepScroll: true, check: amountsAtEnd });
    }
  }
}
// Scene 75 (FA-11, FA11-SIGN, D1172): the sample's ✦ answer says, for each of the two totals, which way it moved (增加 / 减少 / 合计不变, rose by / fell by / total was unchanged). The sample's net deferred tax is not zero, so the answer must not say the two movements offset or compare them; the legitimate expense-versus-tax relation and the signed net deferred tax stay allowed.
function fa11Direction(args) {
  // One regex per named movement: its own unsigned phrase, in a sentence free of offset or comparison wording and of signed amounts. The expense-versus-tax relation and the signed net deferred tax sit in other clauses and stay allowed.
  const movement = (zhSubject, enSubject) => {
    const zhEnd = "。";
    const enEnd = "\\.(?: |$)";
    const zhBan = "抵消|多于|少于|相互|[-\\u2212]\\d";
    const enBan = "offset|more than|less than|[-\\u2212]\\d";
    const zh = `(?:^|${zhEnd})(?:(?!${zhEnd}|${zhBan})[\\s\\S])*?${zhSubject}本期(?:增加 [\\d.,]+ 元|减少 [\\d.,]+ 元|合计不变)(?:(?!${zhEnd}|${zhBan})[\\s\\S])*(?:${zhEnd}|$)`;
    const en = `(?:^|${enEnd})(?:(?!${enEnd}|${enBan})[\\s\\S])*?${enSubject} (?:rose by [\\d.,]+|fell by [\\d.,]+|total was unchanged)(?:(?!${enEnd}|${enBan})[\\s\\S])*(?:${enEnd}|$)`;
    return new RegExp(`${zh}|${en}`, "u");
  };
  return fa11DeferredTax(args, { name: "75-fa11-direction", extra: [movement("递延所得税资产", "asset"), movement("递延所得税负债", "liability")], still: true });
}

// ---- v0.44.0 scenes 76-89: selectors, labels and figures from packages/web/src and the FG26 / FG27 task books; proven only by the gate-2 real-browser rehearsal ----
// Every wait is on an explicit text or state condition (until / waitFor with a filter), never a fixed sleep (Gate 2 lessons of v0.41.0-v0.42.0).

/** Polls every 100 ms until `check` holds; a Playwright timeout inside the check counts as "not yet". */
async function until(page, check, what) {
  const deadline = Date.now() + WAIT_MS;
  while (Date.now() < deadline) {
    if (await check().catch(recoverable(false))) return;
    await page.waitForTimeout(100);
  }
  throw new Error(`assertion failed: ${what} did not hold within ${WAIT_MS} ms`);
}

const textOf = (locator) => locator.innerText({ timeout: 1000 }).catch(recoverable(""));
const escapeRe = (text) => text.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");

/** Sizes the viewport to the lowest of `parts` (scene-local, like scenes 67 and 71b) so the whole result sits in one frame. */
async function fitViewport(page, parts, what) {
  await page.evaluate(() => window.scrollTo(0, 0));
  let bottom = 0;
  for (const part of parts) {
    const box = await part.boundingBox();
    must(box !== null, `${what}: a scene part has no box`);
    bottom = Math.max(bottom, Math.ceil(box.y + box.height));
  }
  await page.setViewportSize({ width: WIDTH, height: Math.max(HEIGHT, bottom + 60) });
  await page.evaluate(() => window.scrollTo(0, 0));
}

/** Clicks the ✦ opener (no send) and waits for the demo-AI badge. */
async function openPanel(page, combo, opener) {
  await page.getByRole("button", { name: new RegExp(opener[combo.lang], "u") }).click();
  await page.getByText(L.badge[combo.lang]).first().waitFor();
}

/**
 * Scene 71b's shape: an edit that keeps the inputs valid shows the stale hint and keeps the old answer;
 * the field, the table, the hint and the answer are all on screen.
 * `region` is the whole results element: text below the table cut 104b and 105b in v0.47.0, so its bottom edge sets the viewport.
 */
async function staleAfterEdit({ page, combo, tag }, { id, field, value, part, region, name, after = [] }) {
  const input = page.locator(field);
  await input.fill(value);
  const hint = page.getByText(L.staleInput[combo.lang], { exact: true });
  await hint.waitFor();
  for (const figure of after) await until(page, async () => (await textOf(part)).includes(figure), `${tag} ${id} table shows ${figure}`);
  const stale = async () => {
    await mustBeOnScreen(page, input, `${tag} ${id} edited field`);
    await mustBeOnScreen(page, part, `${tag} ${id} result table`);
    await mustBeOnScreen(page, region, `${tag} ${id} whole results (bottom edge)`);
    await mustBeOnScreen(page, hint, `${tag} ${id} stale hint`);
    await mustBeOnScreen(page, oldAnswer(page), `${tag} ${id} old answer`);
    must(Number((await input.inputValue()).replace(/,/gu, "")) === Number(value), `${tag} ${id} field does not hold ${value}`);
  };
  await fitViewport(page, [input, region, oldAnswer(page)], `${tag} ${id}`);
  await stale();
  log.push({ step: `${tag} ${id} stale`, hint: await hint.innerText() });
  await shoot(page, combo, `${name}-${tag}`, { keepScroll: true, check: stale });
}

// Scene 76 (FA-27, FAMA-54): the sample's cost 8,500,000.00 ... cumulative difference 2,700,000.00 (investment-property fixtures). 76b: the first year's fair value is changed to 10500000.00; the page shows the stale hint and keeps the old answer.
async function fa27InvestmentProperty(args) {
  const schedule = ipTable(args.page);
  const rows = async () => {
    const text = await schedule.innerText();
    for (const figure of ["500,000.00", "8,500,000.00", "600,000.00", "900,000.00", "1,500,000.00", "1,200,000.00", "2,700,000.00"]) must(text.includes(figure), `${args.tag} FA-27 schedule does not carry ${figure}: ${text}`);
    must(MINUS("300,000.00").test(text), `${args.tag} FA-27 schedule does not show -300,000.00: ${text}`);
  };
  await calculatorInterpret(args, { id: "FA-27", figure: money("8,500,000.00"), explain: L65.explainIp, name: "76-fa27-investment-property", route: IP_ROUTE, answerFigure: [plain("8500000.00"), plain("11200000.00"), plain("2700000.00")], anchor: () => schedule, also: rows, still: true });
  await staleAfterEdit(args, { id: "FA-27", field: "#ip-fairValues-0", value: "10500000.00", part: schedule, region: args.page.locator(".ip-results-body"), name: "76b-fa27-investment-property-stale" });
}

// Scene 77 (FA-27, years beyond the useful life): the ✦ panel is opened first, then the life is set below the years. The page shows the field error, no results, and the ✦ opener blocked with its title.
async function fa27YearsExceed({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "FA-27");
  await recordArrival(page, tag, "FA-27", `catalogue link "${L.open[combo.lang]} FA-27" clicked`, IP_ROUTE);
  await ipTable(page).waitFor();
  const opener = page.getByRole("button", { name: new RegExp(L65.explainIp[combo.lang], "u") });
  await openPanel(page, combo, L65.explainIp);
  await page.locator("#ip-years").fill("3");
  await page.locator("#ip-life").fill("2");
  const issue = page.locator('span[role="alert"]').filter({ hasText: L65.yearsExceed[combo.lang] });
  await issue.first().waitFor();
  await until(page, async () => (await page.locator(".ip-results-body").count()) === 0 && (await ipTable(page).count()) === 0, `${tag} FA-27 results are hidden`);
  // An open ✦ stays usable so it can be collapsed (FAMA-42); only once collapsed does it show the blocked title.
  await opener.click();
  await until(page, async () => (await opener.getAttribute("aria-disabled")) === "true", `${tag} FA-27 ✦ blocked after collapse`);
  const shown = async () => {
    await mustBeOnScreen(page, issue, `${tag} FA-27 years error`);
    must((await page.locator(".ip-results-body").count()) === 0 && (await ipTable(page).count()) === 0, `${tag} FA-27 still shows results`);
    must((await opener.getAttribute("aria-disabled")) === "true", `${tag} FA-27 ✦ is not blocked`);
    must((await opener.getAttribute("title")) === L65.fixInputs[combo.lang], `${tag} FA-27 ✦ blocked title is not "${L65.fixInputs[combo.lang]}"`);
  };
  await fitViewport(page, [issue.first(), opener], `${tag} FA-27 years`);
  await shown();
  log.push({ step: `${tag} FA-27 years error`, error: await issue.first().innerText() });
  await shoot(page, combo, `77-fa27-years-exceed-${tag}`, { noBadge: "the collapsed ✦ is blocked, its panel and badge are closed", keepScroll: true, check: shown });
}

// Scene 78 (FA-28, FAMA-55): recoverable 4,000,000.00 against the group's 5,600,000.00; shortfall 1,600,000.00 = goodwill 600,000.00 + assets 1,000,000.00 (A 257,142.86, B 100,000.00, C 642,857.14). The README's "post-impairment total" is not a figure on the page.
function fa28AssetGroupImpairment(args) {
  const allocation = agiTable(args.page);
  const summary = args.page.locator("dl.agi-summary");
  const shown = async () => {
    const text = await allocation.innerText();
    for (const figure of ["257,142.86", "100,000.00", "642,857.14"]) must(text.includes(figure), `${args.tag} FA-28 allocation does not carry ${figure}: ${text}`);
    const facts = await summary.innerText();
    for (const figure of ["4,000,000.00", "5,600,000.00", "1,600,000.00", "600,000.00", "1,000,000.00"]) must(facts.includes(figure), `${args.tag} FA-28 summary does not carry ${figure}: ${facts}`);
  };
  return calculatorInterpret(args, { id: "FA-28", figure: money("257,142.86"), explain: L65.explainAgi, name: "78-fa28-asset-group-impairment", route: AGI_ROUTE, answerFigure: [plain("4000000.00"), plain("5600000.00"), plain("1600000.00")], anchor: () => allocation, also: shown, still: true });
}

// Scene 79 (MA-23, FAMA-56): CAPM cost of equity 10.20 / WACC 7.92, DDM 11.00 / 8.40 (after-tax debt 4.50, weights 40.00 / 60.00, tax shield 0.60). 79b: growth g is changed to 3.00: DDM cost of equity 9.00 and WACC 7.20, with the stale hint.
async function ma23CostOfCapital(args) {
  const results = cocTable(args.page);
  const summary = args.page.locator("dl.coc-summary");
  const shown = async () => {
    const text = await results.innerText();
    for (const figure of ["10.20", "7.92", "11.00", "8.40"]) must(text.includes(figure), `${args.tag} MA-23 table does not carry ${figure}: ${text}`);
    const facts = await summary.innerText();
    for (const figure of ["4.50", "40.00", "60.00", "0.60"]) must(facts.includes(figure), `${args.tag} MA-23 summary does not carry ${figure}: ${facts}`);
  };
  await calculatorInterpret(args, { id: "MA-23", figure: /10\.20/u, explain: L65.explainCoc, name: "79-ma23-cost-of-capital", route: COC_ROUTE, answerFigure: [/(?<![\d.,])10\.20(?!\d)/u, /(?<![\d.,])11\.00(?!\d)/u], anchor: () => results, also: shown, still: true });
  await staleAfterEdit(args, { id: "MA-23", field: "#coc-growth", value: "3.00", part: results, region: args.page.locator(".coc-results-body"), name: "79b-ma23-cost-of-capital-stale", after: ["9.00", "7.20"] });
}

// Scenes 80-82 (FG-27 cash forecast, task book FG27 §fixture): start month 2026-03, opening cash 50,000.00 (the seeded company FC27). The page has no Calculate button: the inputs are set, [Refresh] is clicked and the claims are waited for.
// Claims (contracts/cash-forecast): lowest balance, and the gap sentence; their zh / en wording is taken from the web labels.
const CF_CLAIMS = {
  lowest3: both(/最低余额[^。]*第 3 周[^。]*5,000\.00/u, /Lowest balance[^.]*week 3[^.]*5,000\.00/u),
  lowest3Zero: both(/最低余额[^。]*第 3 周[^。]*(?<![\d,])0\.00/u, /Lowest balance[^.]*week 3[^.]*(?<![\d,])0\.00/u),
  none: both(/各周末预计余额都不低于零/u, /no week ends below zero/u),
  someWeek: both(/第 1 周末预计余额为[^。]*低于零/u, /week 1 is forecast at[^;]*below zero/u),
  someCount: both(/共有 1 周低于零/u, /1 week\(s\) in all are below zero/u),
};
async function cashForecastScene({ page, combo, tag }, { arDelay, overdue, name, claims, weekFigures, minusFigures = [], outsideFigures, below, ask }) {
  const lang = combo.lang;
  await page.goto(`${base}/#/cash-forecast?company=${seeded.forecastCompany}`);
  await page.locator("#cf-month").fill("2026-03");
  await page.locator("#cf-weeks").fill("4");
  await page.locator("#cf-arDelay").fill(arDelay);
  await page.locator("#cf-apDelay").fill("0");
  await page.locator("#cf-overdue").selectOption(overdue);
  await page.getByRole("button", { name: L65.refresh[lang], exact: true }).click();
  const weeks = page.locator("table.cf-table").first();
  const outside = page.locator("table.cf-table").nth(1);
  const claimsBox = page.locator(".cf-claims").first();
  await until(page, async () => {
    const text = await textOf(claimsBox);
    return claims.every((claim) => claim[lang].test(text));
  }, `${tag} cash forecast (${name}) claims`);
  const shown = async () => {
    must((await textOf(page.locator("p.cf-opening"))).includes("50,000.00"), `${tag} ${name}: the opening cash 50,000.00 is not shown`);
    must((await textOf(page.locator("p.cf-note").first())).includes("2026-02-28"), `${tag} ${name}: the opening date 2026-02-28 is not shown`);
    const week = await weeks.innerText();
    for (const figure of weekFigures) must(week.includes(figure), `${tag} ${name}: the weeks table does not carry ${figure}: ${week}`);
    for (const figure of minusFigures) must(MINUS(figure).test(week), `${tag} ${name}: the weeks table does not show -${figure}: ${week}`);
    const rest = await outside.innerText();
    for (const figure of outsideFigures) must(rest.includes(figure), `${tag} ${name}: the outside table does not carry ${figure}: ${rest}`);
    const text = await claimsBox.innerText();
    for (const claim of claims) must(claim[lang].test(text), `${tag} ${name}: the claims do not say ${claim[lang]}: ${text}`);
    must((await page.locator(".cf-below-text").count()) === (below ? 1 : 0), `${tag} ${name}: ${below ? "the below-zero week is not marked" : "a week is marked below zero"}`);
    await mustBeOnScreen(page, weeks, `${tag} ${name} weeks table`);
    await mustBeOnScreen(page, claimsBox, `${tag} ${name} claims`);
    if (ask) await mustBeOnScreen(page, oldAnswer(page), `${tag} ${name} answer`);
  };
  await openPanel(page, combo, L65.explainCf);
  if (ask) {
    await sendInterpretation(page, combo);
    const now = await answerText(page);
    must(plain("50000.00").test(now) && /(?<![\d.,])[-\u2212]5,?000(?:\.00)?(?![\d.,])/u.test(now), `${tag} ${name}: the answer does not quote the opening 50000.00 and -5000: ${now}`);
    log.push({ step: `${tag} ${name} answer`, answer: now });
  }
  await fitViewport(page, [weeks, outside, claimsBox], `${tag} ${name}`);
  await shown();
  log.push({ step: `${tag} ${name} claims`, claims: await claimsBox.innerText() });
  await shoot(page, combo, `${name}-${tag}`, { keepScroll: true, check: shown });
}
// Scene 80: delays 0 / 0, overdue in the first week: balances 25,000 / 45,000 / 5,000 / 5,000; lowest week 3 at 5,000.00; unscheduled inflow 1,000.00.
const cashForecastBase = (args) => cashForecastScene(args, { arDelay: "0", overdue: "firstWeek", name: "80-cash-forecast-base", claims: [CF_CLAIMS.lowest3, CF_CLAIMS.none], weekFigures: ["35,000.00", "60,000.00", "25,000.00", "45,000.00", "40,000.00", "5,000.00"], outsideFigures: [L65.unscheduled[args.combo.lang], "1,000.00"], below: false, ask: false });
// Scene 81: receivables delayed 7 days: week 1 ends at -5,000.00 (below zero), one week below zero; the ✦ answer quotes the opening and the minus.
const cashForecastGap = (args) => cashForecastScene(args, { arDelay: "7", overdue: "firstWeek", name: "81-cash-forecast-gap", claims: [CF_CLAIMS.someWeek, CF_CLAIMS.someCount], weekFigures: ["60,000.00", "25,000.00", "5,000.00"], minusFigures: ["5,000.00"], outsideFigures: ["1,000.00"], below: true, ask: true });
// Scene 82: overdue items left out: balances 20,000 / 40,000 / 0.00 / 0.00, the 5,000.00 shown as "Overdue, left out", no week below zero.
const cashForecastExclude = (args) => cashForecastScene(args, { arDelay: "0", overdue: "exclude", name: "82-cash-forecast-overdue-excluded", claims: [CF_CLAIMS.lowest3Zero, CF_CLAIMS.none], weekFigures: ["20,000.00", "40,000.00", "0.00"], outsideFigures: [L65.overdueLeftOut[args.combo.lang], "5,000.00"], below: false, ask: false });

// ---- bank statements (FG26, scenes 83-89): the per-company seed of seed-s65.mjs is in the seed ids (bankCompanies / bankStatements by language and scene) ----
function bankUrl(combo, scene, view = "") {
  const company = seeded.bankCompanies?.[combo.lang]?.[scene];
  must(company, `${scene}: the seed ids have no bank company for ${combo.lang} (run seed-s65.mjs)`);
  const given = seeded.bankStatements?.[combo.lang]?.[scene] ?? {};
  const query = new URLSearchParams({ company });
  if (given.account) query.set("bankAccount", given.account);
  if (view === "detail") must(given.id, `${scene}: the seed ids have no statement id`);
  const path = view === "import" ? "/import" : view === "detail" ? `/${given.id}` : "";
  return `${base}/#/bank-statements${path}?${query}`;
}
const BANK_DETAIL_ROUTE = /^#\/bank-statements\/(?!import)[^/?]+/u;
const lineRow = (page, ref) => page.locator("table.bank-lines tbody tr").filter({ hasText: ref });
const matchDialog = (page) => page.locator("dialog").filter({ has: page.locator("#bank-match-title") });
const postingDialog = (page) => page.locator("dialog").filter({ has: page.locator("#bank-posting-title") });
const reverseDialog = (page) => page.locator("dialog").filter({ has: page.locator("#bank-reverse-title") });
const lineButton = (page, combo, kind, line) => page.getByRole("button", { name: L65.lineButton[kind](combo.lang, line), exact: true });
const actionButton = (page, combo, label) => page.getByRole("button", { name: L65[label][combo.lang], exact: true });
const hashOf = (page) => page.evaluate(() => location.hash);
const noBadgeBecause = (what) => `${what} has no ✦`;

async function bankDetail(page, combo, scene) {
  await page.goto(bankUrl(combo, scene, "detail"));
  await page.locator("h2#bank-detail").waitFor();
  await page.locator("table.bank-lines tbody tr").first().waitFor();
}

async function fillStatement(page, statement) {
  for (const [field, value] of [["number", statement.number], ["startDate", statement.startDate], ["endDate", statement.endDate], ["opening", statement.opening], ["closing", statement.closing], ["csv", statement.csv]]) await page.locator(`#bank-${field}`).fill(value);
}

/** Clicks [Preview] and waits for the preview text this input must produce (an older preview stays on screen until the new one replaces it). */
async function previewImport(page, combo, expected, what) {
  await actionButton(page, combo, "preview").click();
  const preview = page.locator("section.bank-preview");
  await preview.waitFor();
  await until(page, async () => expected.test(await textOf(preview)), `${what}: the import preview says ${expected}`);
  return preview;
}

async function importStatement(page, combo, statement, what) {
  await fillStatement(page, statement);
  await previewImport(page, combo, new RegExp(`共 ${statement.lines} 行|${statement.lines} lines`, "u"), what);
  await actionButton(page, combo, "confirmImport").click();
  await until(page, async () => BANK_DETAIL_ROUTE.test(await hashOf(page)), `${what}: the import opened the statement detail`);
  await page.locator("h2#bank-detail").waitFor();
  await page.locator("table.bank-lines tbody tr").first().waitFor();
}

/** The four reconciliation figures, each bound to its own term ("term amount"); a minus sign is U+2212 or "-". */
async function reconciliation(page, combo, [bEnd, tOut, tAhead, difference], what) {
  const lang = combo.lang;
  const facts = page.locator("dl.bank-facts").filter({ hasText: L65.terms.bEnd[lang] });
  const patterns = [["bEnd", bEnd], ["tOut", tOut], ["tAhead", tAhead], ["diff", difference]].map(([term, amount]) => {
    const digits = amount.startsWith("-") ? `[-\\u2212]${escapeRe(amount.slice(1))}` : escapeRe(amount);
    return [term, amount, new RegExp(`${escapeRe(L65.terms[term][lang])}\\s*${digits}(?!\\d|,\\d|\\.\\d)`, "u")];
  });
  const holds = async () => {
    const text = await textOf(facts.first());
    return patterns.every(([, , pattern]) => pattern.test(text));
  };
  await until(page, holds, `${what}: the reconciliation shows ${[bEnd, tOut, tAhead, difference].join(" / ")}`);
  return facts.first();
}

async function pickMemo(dialog, memo) {
  const row = dialog.locator("tr").filter({ hasText: memo });
  await row.first().waitFor();
  await row.first().getByRole("radio").check();
  must(await row.first().getByRole("radio").isChecked(), `the entry ${memo} is not chosen`);
}

/** [Match]; a candidate past the window shows the cross-period tick, which keeps [Match] disabled until it is ticked. */
async function confirmMatch(page, combo, dialog, crossPeriod) {
  const tick = dialog.getByRole("checkbox");
  const match = actionButton(dialog, combo, "match");
  if (crossPeriod) {
    // Known state, not a timer: the chosen candidate is past the window, so the tick shows, unticked, with [Match] disabled until it is ticked.
    await until(page, async () => (await tick.count()) === 1, "the cross-period tick shows for the chosen entry");
    must(!(await tick.isChecked()), "the cross-period tick is already ticked before the choice is confirmed");
    must(await match.isDisabled(), "[Match] is enabled before the cross-period tick");
    await tick.check();
    await until(page, async () => !(await match.isDisabled()), "[Match] enables after the cross-period tick");
  } else {
    await until(page, async () => !(await match.isDisabled()), "[Match] enables for the chosen entry");
    must((await tick.count()) === 0, "an in-window entry shows a cross-period tick");
  }
  await match.click();
  await dialog.waitFor({ state: "hidden" });
}

async function matchLine(page, combo, line, memo, crossPeriod = false) {
  await lineButton(page, combo, "choose", line).click();
  const dialog = matchDialog(page);
  await dialog.waitFor();
  await pickMemo(dialog, memo);
  await confirmMatch(page, combo, dialog, crossPeriod);
}

/** Adjust or correct one line through its dialog: (pick an entry), kind, counter account, [Preview], the draft (optionally shot), [Approve posting]. */
async function postLine(page, combo, opener, { pick, kind, counter, previewed, approve = true }) {
  const lang = combo.lang;
  await opener.click();
  const dialog = postingDialog(page);
  await dialog.waitFor();
  if (pick) await pickMemo(dialog, pick);
  // The select sits inside its label, so the label's name also carries the option texts: match its start, not the whole name.
  if (kind) await dialog.getByLabel(new RegExp(`^${escapeRe(L65.kind[lang])}`, "u")).selectOption(kind);
  await dialog.getByLabel(L65.counter[lang]).fill(counter);
  await actionButton(dialog, combo, "preview").click();
  await dialog.locator("h3#bank-draft").waitFor();
  await previewed?.(dialog);
  await actionButton(dialog, combo, approve ? "approve" : "close").click();
  await dialog.waitFor({ state: "hidden" });
}

async function autoMatch(page, combo) {
  await actionButton(page, combo, "autoMatch").click();
  await page.getByRole("status").filter({ hasText: /新匹配 \d+ 行|\d+ lines newly matched/u }).first().waitFor();
}

async function lineStatus(page, ref, pattern, what) {
  await until(page, async () => pattern.test(await textOf(lineRow(page, ref).first())), `${what}: line ${ref} shows ${pattern}`);
}

// Scene 83 (FG26-A, from an empty company with the ten vouchers B1-B10): register the cash bank account, import the March statement (task book §7: opening 50,000.00, closing 58,027.34, nine lines); 83b the saved statement.
async function bankImport({ page, combo, tag }) {
  const lang = combo.lang;
  await page.goto(bankUrl(combo, "s83"));
  await page.locator("#bank-accountCode").fill("1000");
  await page.locator("#bank-accountName").fill("Demo bank 1000");
  await page.locator("form.bank-register").getByRole("button", { name: L65.register[lang], exact: true }).click();
  const toImport = page.getByRole("link", { name: L65.importLink[lang], exact: true }).first();
  await toImport.waitFor();
  await toImport.click();
  await until(page, async () => /^#\/bank-statements\/import/u.test(await hashOf(page)), `${tag} the account list opened the import page`);
  await fillStatement(page, MARCH);
  const preview = await previewImport(page, combo, /共 9 行|9 lines/u, `${tag} scene 83`);
  const confirm = actionButton(page, combo, "confirmImport");
  const previewed = async () => {
    must(/共 9 行|9 lines/u.test(await preview.innerText()), `${tag} scene 83: the preview does not say 9 lines`);
    must(!(await confirm.isDisabled()), `${tag} scene 83: [Confirm import] is disabled on a valid preview`);
    await mustBeOnScreen(page, preview, `${tag} scene 83 import preview`);
  };
  await fitViewport(page, [preview], `${tag} scene 83`);
  await previewed();
  await shoot(page, combo, `83-bank-import-preview-${tag}`, { noBadge: noBadgeBecause("the import page"), keepScroll: true, check: previewed });
  await confirm.click();
  await until(page, async () => BANK_DETAIL_ROUTE.test(await hashOf(page)), `${tag} the import opened the statement detail`);
  await page.locator("h2#bank-detail").waitFor();
  const lines = page.locator("table.bank-lines");
  await lines.waitFor();
  await openPanel(page, combo, L65.explainBank);
  const saved = async () => {
    const facts = await page.locator("dl.bank-facts").first().innerText();
    for (const figure of ["50,000.00", "58,027.34"]) must(facts.includes(figure), `${tag} scene 83b: the statement facts do not carry ${figure}: ${facts}`);
    const text = await lines.innerText();
    for (const ref of ["BR-01", "BR-09"]) must(text.includes(ref), `${tag} scene 83b: the lines do not carry ${ref}`);
    await mustBeOnScreen(page, page.locator("h2#bank-detail"), `${tag} scene 83b statement title`);
  };
  await fitViewport(page, [lines], `${tag} scene 83b`);
  await saved();
  await shoot(page, combo, `83b-bank-statement-imported-${tag}`, { keepScroll: true, check: saved });
}

// Scene 84 (FG26-A, from a registered account): two import refusals. 84: closing 58,027.33 (balance_mismatch); 84b: closing restored and opening 49,999.99 (opening_mismatch). [Confirm import] stays disabled.
async function bankImportErrors({ page, combo, tag }) {
  const lang = combo.lang;
  await page.goto(bankUrl(combo, "s84", "import"));
  await fillStatement(page, { ...MARCH, closing: "58027.33" });
  // The page puts each field refusal right under its field (no "cannot import" heading, which is only for refusals outside a field); [Confirm import] stays disabled.
  const fieldError = (field) => page.locator(`#bank-${field}-error`);
  const balance = L65.balanceMismatch[lang];
  const opening = L65.openingMismatch[lang];
  const refused = async (field, message, otherField) => {
    const error = fieldError(field);
    const text = await error.innerText();
    must(text.includes(message), `${tag} scene 84: the refusal "${message}" is missing under ${field}: ${text}`);
    if (otherField) must((await fieldError(otherField).count()) === 0, `${tag} scene 84: the other field ${otherField} shows a refusal too`);
    must(await actionButton(page, combo, "confirmImport").isDisabled(), `${tag} scene 84: [Confirm import] is enabled on a refused preview`);
    await mustBeOnScreen(page, error, `${tag} scene 84 ${field} refusal`);
    await mustBeOnScreen(page, page.locator(`#bank-${field}`), `${tag} scene 84 ${field} field`);
  };
  const preview = async (field, message, otherField, what) => {
    await actionButton(page, combo, "preview").click();
    await until(page, async () => (!otherField || (await fieldError(otherField).count()) === 0) && (await textOf(fieldError(field))).includes(message), `${what}: ${field} shows "${message}"`);
  };
  await preview("closing", balance, "opening", `${tag} scene 84`);
  await fitViewport(page, [fieldError("closing"), page.locator("#bank-closing")], `${tag} scene 84`);
  await refused("closing", balance, "opening");
  await shoot(page, combo, `84-bank-import-balance-mismatch-${tag}`, { noBadge: noBadgeBecause("the import page"), keepScroll: true, check: () => refused("closing", balance, "opening") });
  await page.locator("#bank-closing").fill(MARCH.closing);
  await page.locator("#bank-opening").fill("49999.99");
  // The changed opening also breaks opening + lines = closing, so the page shows the balance refusal under the closing as well as the opening refusal.
  await preview("opening", opening, null, `${tag} scene 84b`);
  // Both refusals are in the shot: fit and guard each under its field.
  const bothRefused = async () => {
    await refused("opening", opening, null);
    must((await textOf(fieldError("closing"))).includes(balance), `${tag} scene 84b: the closing refusal is missing`);
    await mustBeOnScreen(page, fieldError("closing"), `${tag} scene 84b closing refusal`);
    await mustBeOnScreen(page, page.locator("#bank-closing"), `${tag} scene 84b closing field`);
  };
  await fitViewport(page, [fieldError("opening"), page.locator("#bank-opening"), fieldError("closing"), page.locator("#bank-closing")], `${tag} scene 84b`);
  await bothRefused();
  await shoot(page, combo, `84b-bank-import-opening-mismatch-${tag}`, { noBadge: noBadgeBecause("the import page"), keepScroll: true, check: bothRefused });
}

// Scene 85 (FG26-B, from the imported March statement): [Auto-match] pairs five lines and leaves line 5 ambiguous (B7 and B8 both fit); 85b the candidate dialog with B7 (rent-03) chosen; 85c line 5 matched.
async function bankMatching({ page, combo, tag }) {
  await bankDetail(page, combo, "s85");
  await autoMatch(page, combo);
  await lineStatus(page, "BR-05", L65.ambiguous, `${tag} scene 85`);
  await lineStatus(page, "BR-01", L65.matched, `${tag} scene 85`);
  const lines = page.locator("table.bank-lines");
  const paired = async () => {
    must(L65.ambiguous.test(await lineRow(page, "BR-05").first().innerText()), `${tag} scene 85: line 5 is not ambiguous`);
    must(L65.matched.test(await lineRow(page, "BR-01").first().innerText()), `${tag} scene 85: line 1 is not matched`);
    await mustBeOnScreen(page, lines, `${tag} scene 85 lines`);
  };
  await fitViewport(page, [lines], `${tag} scene 85`);
  await paired();
  await shoot(page, combo, `85-bank-auto-match-${tag}`, { noBadge: noBadgeBecause("the statement before ✦ is opened"), keepScroll: true, check: paired });
  await lineButton(page, combo, "choose", 5).click();
  const dialog = matchDialog(page);
  await dialog.waitFor();
  await pickMemo(dialog, "rent-03");
  const chosen = async () => {
    await mustBeOnScreen(page, dialog.locator("h2#bank-match-title"), `${tag} scene 85b dialog title`);
    must(await dialog.locator("tr").filter({ hasText: "rent-03" }).first().getByRole("radio").isChecked(), `${tag} scene 85b: B7 (rent-03) is not chosen`);
  };
  await page.setViewportSize({ width: WIDTH, height: HEIGHT });
  await chosen();
  await shoot(page, combo, `85b-bank-match-dialog-${tag}`, { noBadge: noBadgeBecause("the match dialog"), check: chosen });
  await confirmMatch(page, combo, dialog);
  await lineStatus(page, "BR-05", L65.matched, `${tag} scene 85c`);
  await openPanel(page, combo, L65.explainBank);
  const matched = async () => {
    must(L65.matched.test(await lineRow(page, "BR-05").first().innerText()), `${tag} scene 85c: line 5 is not matched`);
    await mustBeOnScreen(page, lines, `${tag} scene 85c lines`);
  };
  await fitViewport(page, [lines], `${tag} scene 85c`);
  await matched();
  await shoot(page, combo, `85c-bank-matched-${tag}`, { keepScroll: true, check: matched });
}

// Scene 86 (FG26-C, from auto-matched with line 5 on B7): line 6 the bank fee against 5000, line 7 the interest against 4000, line 8 corrected against B9 (p-r3, one cent away) with 4000. Then B_end 57,777.34, T_out 350.00, T_ahead 600.00, difference 0.00.
async function bankAdjustments({ page, combo, tag }) {
  await bankDetail(page, combo, "s86");
  const draftShot = (name, what) => async (dialog) => {
    const draft = dialog.locator("h3#bank-draft");
    const shown = async () => {
      await mustBeOnScreen(page, draft, `${tag} ${what} draft`);
      must(/BANK:/u.test(await draft.innerText()), `${tag} ${what}: the draft heading has no BANK: source reference`);
    };
    await shown();
    await shoot(page, combo, `${name}-${tag}`, { noBadge: noBadgeBecause("the posting dialog"), check: shown });
  };
  await postLine(page, combo, lineButton(page, combo, "adjust", 6), { kind: "fee", counter: "5000", previewed: draftShot("86-bank-adjust-preview", "scene 86 fee") });
  await postLine(page, combo, lineButton(page, combo, "adjust", 7), { kind: "interest", counter: "4000" });
  await postLine(page, combo, lineButton(page, combo, "correct", 8), { pick: "p-r3", counter: "4000", previewed: draftShot("86b-bank-correct-preview", "scene 86b correction") });
  const facts = await reconciliation(page, combo, ["57,777.34", "350.00", "600.00", "0.00"], `${tag} scene 86`);
  await page.getByText(L65.canComplete).first().waitFor();
  await openPanel(page, combo, L65.explainBank);
  const reconciled = async () => {
    await reconciliation(page, combo, ["57,777.34", "350.00", "600.00", "0.00"], `${tag} scene 86c`);
    await mustBeOnScreen(page, page.locator("h3#bank-reconcile"), `${tag} scene 86c reconciliation title`);
  };
  await fitViewport(page, [facts], `${tag} scene 86c`);
  await reconciled();
  log.push({ step: `${tag} scene 86 reconciliation`, facts: await facts.innerText() });
  await shoot(page, combo, `86c-bank-reconciled-${tag}`, { keepScroll: true, check: reconciled });
}

// Scene 87 (FG26-D, from the fully matched March): complete March; import April, [Auto-match] (line 1 on B5), lines 2 and 3 by hand on B6 (p-p2) and B8 (rent-04) with the cross-period tick; April 58,377.34 / 0.00 / 0.00 / 0.00; complete April; [Reopen] with a reason (shot before confirming); confirm: the statement is open again.
async function bankCompleteReopen({ page, combo, tag }) {
  const lang = combo.lang;
  await bankDetail(page, combo, "s87");
  await reconciliation(page, combo, ["57,777.34", "350.00", "600.00", "0.00"], `${tag} scene 87 March`);
  await page.getByText(L65.canComplete).first().waitFor();
  await actionButton(page, combo, "complete").click();
  await actionButton(page, combo, "reopen").waitFor();
  const lines = page.locator("table.bank-lines");
  const completedMarch = async () => {
    await actionButton(page, combo, "reopen").waitFor();
    must((await actionButton(page, combo, "complete").count()) === 0, `${tag} scene 87: a completed statement still offers [Complete reconciliation]`);
    await mustBeOnScreen(page, lines, `${tag} scene 87 lines`);
  };
  await fitViewport(page, [lines], `${tag} scene 87`);
  await completedMarch();
  await shoot(page, combo, `87-bank-march-completed-${tag}`, { noBadge: noBadgeBecause("the statement before ✦ is opened"), keepScroll: true, check: completedMarch });
  await page.goto(bankUrl(combo, "s87", "import"));
  await importStatement(page, combo, APRIL, `${tag} scene 87 April`);
  await autoMatch(page, combo);
  await lineStatus(page, "BR-10", L65.matched, `${tag} scene 87 April`);
  await matchLine(page, combo, 2, "p-p2", true);
  await matchLine(page, combo, 3, "rent-04", true);
  const facts = await reconciliation(page, combo, ["58,377.34", "0.00", "0.00", "0.00"], `${tag} scene 87 April`);
  await page.getByText(L65.canComplete).first().waitFor();
  await actionButton(page, combo, "complete").click();
  await actionButton(page, combo, "reopen").waitFor();
  const completedApril = async () => {
    await reconciliation(page, combo, ["58,377.34", "0.00", "0.00", "0.00"], `${tag} scene 87b`);
    await mustBeOnScreen(page, page.locator("h3#bank-reconcile"), `${tag} scene 87b reconciliation title`);
  };
  await fitViewport(page, [facts, actionButton(page, combo, "reopen")], `${tag} scene 87b`);
  await completedApril();
  await shoot(page, combo, `87b-bank-april-completed-${tag}`, { noBadge: noBadgeBecause("the statement before ✦ is opened"), keepScroll: true, check: completedApril });
  await actionButton(page, combo, "reopen").click();
  const reason = page.getByLabel(L65.reopenReason[lang]);
  await reason.fill(lang === "zh" ? "对账单录入有误，需要重新核对" : "The statement was entered wrongly and must be checked again");
  const confirm = actionButton(page, combo, "reopenConfirm");
  const asking = async () => {
    await mustBeOnScreen(page, reason, `${tag} scene 87c reason field`);
    must(!(await confirm.isDisabled()), `${tag} scene 87c: [Confirm reopening] is disabled with a reason`);
  };
  await fitViewport(page, [reason, confirm], `${tag} scene 87c`);
  await asking();
  await shoot(page, combo, `87c-bank-reopen-reason-${tag}`, { noBadge: noBadgeBecause("the reopen form"), keepScroll: true, check: asking });
  await confirm.click();
  await actionButton(page, combo, "complete").waitFor();
  await openPanel(page, combo, L65.explainBank);
  const reopened = async () => {
    must((await actionButton(page, combo, "reopen").count()) === 0, `${tag} scene 87d: the statement still offers [Reopen]`);
    await reconciliation(page, combo, ["58,377.34", "0.00", "0.00", "0.00"], `${tag} scene 87d`);
  };
  await fitViewport(page, [facts, actionButton(page, combo, "complete")], `${tag} scene 87d`);
  await reopened();
  await shoot(page, combo, `87d-bank-april-reopened-${tag}`, { keepScroll: true, check: reopened });
}

// Scene 88 (FG26-C/D, from a matched statement with no fee posted): line 6's fee adjustment is previewed and closed without approval, then [Complete reconciliation] is refused ("Lines 6 have no valid match"); then line 6's fee is approved and posted, and 88b the reversal dialog of that fee adjustment on the still-open statement is previewed (draft source reference ...:6:rev), not approved: a preview, so no posted balances are asserted.
async function bankRefusalReverse({ page, combo, tag }) {
  await bankDetail(page, combo, "s88");
  await postLine(page, combo, lineButton(page, combo, "adjust", 6), { kind: "fee", counter: "5000", approve: false });
  await actionButton(page, combo, "complete").click();
  const refusal = page.getByRole("alert").filter({ hasText: /第 6 行没有有效匹配|Lines? 6 have no valid match/u });
  await refusal.first().waitFor();
  const refused = async () => {
    await mustBeOnScreen(page, refusal, `${tag} scene 88 refusal`);
    must((await actionButton(page, combo, "reopen").count()) === 0, `${tag} scene 88: the refused statement shows [Reopen]`);
  };
  await fitViewport(page, [refusal.first(), page.locator("table.bank-lines")], `${tag} scene 88`);
  await refused();
  log.push({ step: `${tag} scene 88 refusal`, alert: await refusal.first().innerText() });
  await shoot(page, combo, `88-bank-complete-refused-${tag}`, { noBadge: noBadgeBecause("the statement before ✦ is opened"), keepScroll: true, check: refused });
  await postLine(page, combo, lineButton(page, combo, "adjust", 6), { kind: "fee", counter: "5000" });
  await lineButton(page, combo, "reverse", 6).waitFor();
  await lineButton(page, combo, "reverse", 6).click();
  const dialog = reverseDialog(page);
  await dialog.waitFor();
  await actionButton(dialog, combo, "preview").click();
  const draft = dialog.locator("h3#bank-draft").filter({ hasText: /:6:rev/u });
  await draft.first().waitFor();
  const previewed = async () => {
    await mustBeOnScreen(page, draft.first(), `${tag} scene 88b reversal draft`);
    must(!(await dialog.isHidden()), `${tag} scene 88b: the reversal dialog is not open`);
  };
  await page.setViewportSize({ width: WIDTH, height: HEIGHT });
  await previewed();
  log.push({ step: `${tag} scene 88b reversal draft`, draft: await draft.first().innerText() });
  await shoot(page, combo, `88b-bank-reverse-preview-${tag}`, { noBadge: noBadgeBecause("the reversal dialog"), check: previewed });
  await actionButton(dialog, combo, "close").click();
  await dialog.waitFor({ state: "hidden" });
}

// Scene 89 (FG26-C, ✦ bankStatement on the matched March statement): the answer quotes B_end 57,777.34, T_out 350.00, T_ahead 600.00 and carries no account name, period or line description.
async function bankInterpret({ page, combo, tag }) {
  await bankDetail(page, combo, "s89");
  await askInterpretation(page, combo, L65.explainBank);
  const facts = await reconciliation(page, combo, ["57,777.34", "350.00", "600.00", "0.00"], `${tag} scene 89`);
  await fitViewport(page, [facts], `${tag} scene 89`);
  await shootInterpretation(page, combo, `89-bank-interpret-${tag}`, {
    anchor: async () => {
      await reconciliation(page, combo, ["57,777.34", "350.00", "600.00", "0.00"], `${tag} scene 89 anchor`);
      await mustBeOnScreen(page, page.locator("h3#bank-reconcile"), `${tag} scene 89 reconciliation title`);
    },
    checkAnswer: (answer) => {
      for (const figure of ["57777.34", "350.00", "600.00"]) must(plain(figure).test(answer), `${tag} scene 89 answer does not quote ${figure}: ${answer}`);
    },
    withheld: ["Demo bank", "2026-03", "Customer receipt", "Supplier payment", "Supplier invoice", "Office rent", "Bank fee", "Interest"],
  });
}

// Scene 89b (FG26-C): a voided statement offers no ✦, no [Complete reconciliation] and no [Reopen].
async function bankVoided({ page, combo, tag }) {
  await bankDetail(page, combo, "s89v");
  const bare = async () => {
    for (const [what, count] of [["✦", await page.getByRole("button", { name: new RegExp(L65.explainBank[combo.lang], "u") }).count()], ["[Complete reconciliation]", await actionButton(page, combo, "complete").count()], ["[Reopen]", await actionButton(page, combo, "reopen").count()]]) must(count === 0, `${tag} scene 89b: a voided statement offers ${what}`);
    await mustBeOnScreen(page, page.locator("h2#bank-detail"), `${tag} scene 89b statement title`);
  };
  await bare();
  await shoot(page, combo, `89b-bank-voided-${tag}`, { noBadge: noBadgeBecause("a voided statement"), check: bare });
}

/** Opens /trade on the payment-terms kind and waits for the seeded rows' ✦ buttons. */
async function openTradeTerms(page, combo) {
  await page.goto(`${base}/#/trade?company=DEFAULT`);
  await page.locator("#trade-kind").selectOption("tradeTerms");
  const opener = (code) => page.getByRole("button", { name: combo.lang === "zh" ? `解读 ${code}` : `Explain ${code}`, exact: true });
  await opener(seeded.termsWhole).waitFor();
  await opener(seeded.termsPartial).waitFor();
  return opener;
}

// Scene 68 (AI-31): the row of payment terms N10W (no partial discount). The answer names the code, says the discount applies to invoices only and that an invoice part-paid first and settled later gets none; it must not say a part settled may also take the discount.
async function tradeTermsInterpret({ page, combo, tag }) {
  const opener = await openTradeTerms(page, combo);
  const code = seeded.termsWhole;
  await opener(code).click();
  await sendInterpretation(page, combo);
  const row = page.getByRole("row").filter({ has: page.getByRole("cell", { name: code, exact: true }) });
  await revealTop(page, row.first());
  await shootInterpretation(page, combo, `68-trade-terms-interpret-${tag}`, {
    anchor: async () => {
      await mustBeOnScreen(page, opener(code), `${tag} ${code} ✦ (the open row)`);
    },
    checkAnswer: (answer) => {
      must(answer.includes(code), `${tag} terms answer does not name ${code}: ${answer}`);
      const whole = combo.lang === "zh" ? "先部分付款、之后再结清余额的，余额核销不享折扣" : "part-paid first and settled later gets no discount on the balance";
      const partial = combo.lang === "zh" ? "本次核销部分也可享折扣" : "the part settled may also take the discount";
      must(answer.includes(whole), `${tag} terms answer lacks the whole-settlement-only sentence: ${answer}`);
      must(!answer.includes(partial), `${tag} terms answer promises a partial-settlement discount: ${answer}`);
      must(combo.lang === "zh" ? answer.includes("贷项等其他单据不享") : answer.includes("credit notes and other documents never do"), `${tag} terms answer does not limit the discount to invoices: ${answer}`);
    },
  });
}

// Scene 69 (AI-31): with N10W's panel open, N30's ✦ is blocked with the reason "先收起当前解读" while N10W's is not; Esc then closes the panel and the focus returns to N10W's ✦ (the focus is read from the page, not assumed).
async function tradeOtherRowBlocked({ page, combo, tag }) {
  const opener = await openTradeTerms(page, combo);
  const [open, other] = [seeded.termsWhole, seeded.termsPartial];
  await opener(open).click();
  const panel = page.locator("aside.ai-interpret");
  await panel.waitFor();
  const blocked = async () => {
    await mustBeOnScreen(page, opener(other), `${tag} ${other} ✦ (another row)`);
    await mustBlocked(opener(open), false, `${tag} ${open} ✦ (the open row)`);
    await mustBlocked(opener(other), true, `${tag} ${other} ✦ (another row)`);
    const reason = await opener(other).getAttribute("title");
    must(reason === L.collapseFirst[combo.lang], `${tag} ${other} ✦ title is not the "collapse the open interpretation first" reason: ${reason}`);
  };
  await blocked();
  await shoot(page, combo, `69-trade-panel-blocks-${tag}`, { keepScroll: true, check: blocked });
  await page.keyboard.press("Escape");
  await panel.waitFor({ state: "detached" });
  const focused = await page.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? "");
  const expected = combo.lang === "zh" ? `解读 ${open}` : `Explain ${open}`;
  log.push({ step: `${tag} trade Esc`, focused });
  must(focused === expected, `${tag} focus after Esc is "${focused}", expected "${expected}"`);
  await mustBlocked(opener(other), false, `${tag} ${other} ✦ after Esc`);
}

// Scene 70 (AUDIT-13 / D990): FA-8's ✦ answer shown on the page, in both languages, stays within 1200 characters and keeps its figures (the three costs of goods sold). The limit and the figures are asserted before and after the shot, and the shot is bound to the FA-8 result cells (the interpreted object) being fully in the viewport and unobstructed (TEMPLATE 27c), as in scene 14.
async function fa8AnswerLength({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "FA-8");
  await page.getByRole("heading", { name: L.fa8Results[combo.lang] }).waitFor();
  await page.getByRole("button", { name: L.explain8Inv[combo.lang] }).click();
  await sendInterpretation(page, combo);
  const check = async () => {
    await mustBeOnScreen(page, page.locator(".ai-interpret article.ai-result .ai-interpret-answer"), `${tag} FA-8 answer`);
    const answer = await answerText(page);
    must(answer.length <= 1200, `${tag} FA-8 answer is ${answer.length} characters, over the 1200 limit`);
    for (const figure of ["39350.00", "39795.92", "39500.69"]) must(plain(figure).test(answer), `${tag} FA-8 answer does not quote ${figure}: ${answer}`);
  };
  await check();
  log.push({ step: `${tag} FA-8 answer length`, length: (await answerText(page)).length });
  const cells = resultCells(page, `${tag} FA-8`, {
    cells: [
      { selector: fa8Cell(1, 4), expected: "12,650.00" }, { selector: fa8Cell(2, 4), expected: "12,204.08" }, { selector: fa8Cell(3, 4), expected: "12,499.31" },
    ],
  });
  await shoot(page, combo, `70-fa8-answer-length-${tag}`, { ...cells, check: async () => { await cells.check(); await check(); } });
}

// ---- v0.44.0 scenes 90-95 (S66): FG32-B accruals and automatic reversals, then the ✦ entries; the per-scene companies of seed-s66.mjs are in the seed ids (accrualCompanies / accrualIds by language) ----
// Selectors and labels come from packages/web/src (accrual-form.tsx, accrual-detail.tsx, close-accruals.tsx, close-action-bar.tsx) and are proven only by the gate-2 real-browser rehearsal (D1036 ①). The accrual pages have no ✦ scope of their own (FG32-B §6 decision ⑥), so they shoot with noBadge and the reason in the log.
const L66 = {
  kindExpense: both("应计费用", "Accrued expense"),
  preview: both("预览", "Preview"),
  confirm: both("确认", "Confirm"),
  reversed: both("已冲回", "Reversed"),
  pending: both("待冲回", "Awaiting reversal"),
  impact: both("两期影响", "Effect on two periods"),
  reversalSource: both("冲回来源：本笔计提", "Reversal source: this accrual"),
  closePreview: both("预览结账", "Preview close"),
  closeConfirm: both("确认结账", "Confirm close"),
  closedStatus: both("关闭", "Closed"),
  openNext: both("打开下一期间", "Open next period"),
  blockTitle: both("以下应计待冲回，生成冲回或作废后才能关闭：", "Reverse or void these pending accruals before closing:"),
  explainSchedule: both("解读这个摊销计划", "Interpret this schedule"),
  later: (lang, date) => (lang === "zh" ? `冲回日 ${date}，待该期间开放后生成` : `Reversal date ${date}: generated once that period is open.`),
  pendingCount: (lang, count) => (lang === "zh" ? `待冲回 ${count} 笔` : `${count} awaiting reversal`),
};
const ACCRUAL_DETAIL_ROUTE = /^#\/deferral-schedules\/accruals\/(?!new)[^/?]+/u;
const accrualCompany = (combo, what) => {
  const company = seeded.accrualCompanies?.[combo.lang]?.[what];
  must(company, `${what}: the seed ids have no accrual company for ${combo.lang} (run seed-s66.mjs)`);
  return company;
};
const accrualUrl = (combo, what, tail = "") => `${base}/#/deferral-schedules/accruals${tail}?${new URLSearchParams({ company: accrualCompany(combo, what) })}`;
const accrualFacts = (page) => page.locator("dl.deferral-facts").first();

async function fillAccrual(page, combo, { name, basis, amount, period }) {
  await page.getByRole("radio", { name: L66.kindExpense[combo.lang] }).click();
  for (const [field, value] of [["name", name], ["basis", basis], ["amount", amount], ["period", period], ["balanceAccount", "2241"], ["plAccount", "6610"]]) await page.locator(`#accrual-${field}`).fill(value);
}

/** Previews the filled form and returns the preview block (its section is named like the button). */
async function previewAccrual(page, combo, what) {
  await page.getByRole("button", { name: L66.preview[combo.lang], exact: true }).click();
  const block = page.locator(`section[aria-label="${L66.preview[combo.lang]}"]`);
  await block.waitFor();
  await until(page, async () => (await textOf(block)).includes("1,200.00"), `${what}: the accrual preview shows 1,200.00`);
  return block;
}

/** Confirms the preview and waits for the new accrual's detail page; returns the accrual id from the address. */
async function confirmAccrual(page, combo, block, what) {
  await block.getByRole("button", { name: L66.confirm[combo.lang], exact: true }).click();
  await until(page, async () => ACCRUAL_DETAIL_ROUTE.test(await hashOf(page)), `${what}: the confirm opened the accrual detail`);
  await page.locator("h2#accrual-detail").waitFor();
  return (await hashOf(page)).match(/accruals\/([^/?]+)/u)[1];
}

// Scene 90 (FG32-B paired path): expense 1,200.00 for 2026-01 with February open: the preview shows the accrual journal (2026-01-31), the reversal journal (2026-02-01) and, in teaching mode, the two-period impact; the confirm lands on the detail, already reversed.
async function accrualPaired({ page, combo, tag }) {
  const lang = combo.lang;
  await page.goto(accrualUrl(combo, "paired", "/new"));
  await page.locator("h2#accrual-new").waitFor();
  await fillAccrual(page, combo, { name: "1月电费 / January electricity", basis: "Meter reading, invoice not yet received", amount: "1200.00", period: "2026-01" });
  const block = await previewAccrual(page, combo, `${tag} scene 90`);
  const previewed = async () => {
    const text = await textOf(block);
    for (const figure of ["1,200.00", "2026-01-31", "2026-02-01", L66.impact[lang]]) must(text.includes(figure), `${tag} scene 90: the preview lacks ${figure}: ${text}`);
    await mustBeOnScreen(page, block, `${tag} scene 90 preview block`);
  };
  await fitViewport(page, [block], `${tag} scene 90`);
  await previewed();
  await shoot(page, combo, `90-accrual-paired-preview-${tag}`, { noBadge: noBadgeBecause("the accrual form"), keepScroll: true, check: previewed });
  await confirmAccrual(page, combo, block, `${tag} scene 90`);
  const settled = async () => {
    const facts = await textOf(accrualFacts(page));
    for (const figure of [L66.reversed[lang], "1,200.00", "2026-01-31", "2026-02-01"]) must(facts.includes(figure), `${tag} scene 90b: the facts lack ${figure}: ${facts}`);
    must((await textOf(page.locator("section[aria-labelledby=accrual-detail]"))).includes(L66.reversalSource[lang]), `${tag} scene 90b: no reversal source line`);
    await mustBeOnScreen(page, page.locator("h2#accrual-detail"), `${tag} scene 90b accrual title`);
  };
  await settled();
  await shoot(page, combo, `90b-accrual-paired-detail-${tag}`, { noBadge: noBadgeBecause("the accrual detail"), check: settled });
}

// Scene 91 (FG32-B year end, the supported flow): accrual for 2026-12 (the reversal date 2027-01-01 waits for the period) -> "awaiting reversal" in the detail and the list -> close 2026-12 (not blocked) -> open the next period -> the reversal is generated and the accrual is "Reversed".
async function accrualYearEnd({ page, combo, tag }) {
  const lang = combo.lang;
  const company = accrualCompany(combo, "yearEnd");
  await page.goto(accrualUrl(combo, "yearEnd", "/new"));
  await page.locator("h2#accrual-new").waitFor();
  await fillAccrual(page, combo, { name: "12月电费 / December electricity", basis: "Meter reading, invoice not yet received", amount: "1200.00", period: "2026-12" });
  const block = await previewAccrual(page, combo, `${tag} scene 91`);
  const waiting = async () => {
    const text = await textOf(block);
    must(text.includes(L66.later(lang, "2027-01-01")), `${tag} scene 91: the preview does not say the reversal waits for 2027-01-01: ${text}`);
    must(text.includes("2026-12-31"), `${tag} scene 91: the preview lacks the accrual date 2026-12-31`);
    await mustBeOnScreen(page, block, `${tag} scene 91 preview block`);
  };
  await fitViewport(page, [block], `${tag} scene 91`);
  await waiting();
  await shoot(page, combo, `91-accrual-year-end-preview-${tag}`, { noBadge: noBadgeBecause("the accrual form"), keepScroll: true, check: waiting });
  const id = await confirmAccrual(page, combo, block, `${tag} scene 91`);
  const pendingDetail = async () => {
    const facts = await textOf(accrualFacts(page));
    for (const figure of [L66.pending[lang], "2026-12-31"]) must(facts.includes(figure), `${tag} scene 91b: the facts lack ${figure}: ${facts}`);
    await mustBeOnScreen(page, page.locator("h2#accrual-detail"), `${tag} scene 91b accrual title`);
  };
  await pendingDetail();
  await shoot(page, combo, `91b-accrual-pending-detail-${tag}`, { noBadge: noBadgeBecause("the accrual detail"), check: pendingDetail });
  await page.goto(accrualUrl(combo, "yearEnd"));
  const listed = async () => {
    must((await textOf(page.locator("section[aria-labelledby=accrual-list]"))).includes(L66.pendingCount(lang, 1)), `${tag} scene 91c: the list does not say ${L66.pendingCount(lang, 1)}`);
    await mustBeOnScreen(page, page.locator("h2#accrual-list"), `${tag} scene 91c list title`);
  };
  await until(page, async () => (await textOf(page.locator("section[aria-labelledby=accrual-list]"))).includes(L66.pendingCount(lang, 1)), `${tag} scene 91c the list shows one pending accrual`);
  await listed();
  await shoot(page, combo, `91c-accrual-list-pending-${tag}`, { noBadge: noBadgeBecause("the accrual list"), check: listed });
  await page.goto(`${base}/#/period-close?${new URLSearchParams({ company, month: "2026-12" })}`);
  await page.getByRole("button", { name: L66.closePreview[lang], exact: true }).click();
  const confirmClose = page.getByRole("button", { name: L66.closeConfirm[lang], exact: true });
  await until(page, async () => await confirmClose.isEnabled(), `${tag} scene 91d: [Confirm close] enables (the pending accrual's reversal date lies in 2027-01, so 2026-12 is not blocked)`);
  const unblocked = async () => {
    must((await page.getByRole("alert").filter({ hasText: L66.blockTitle[lang] }).count()) === 0, `${tag} scene 91d: the close is blocked by an accrual`);
    must(await confirmClose.isEnabled(), `${tag} scene 91d: [Confirm close] is disabled`);
    await mustBeOnScreen(page, confirmClose, `${tag} scene 91d [Confirm close]`);
  };
  await unblocked();
  await shoot(page, combo, `91d-close-december-${tag}`, { noBadge: noBadgeBecause("the period close page"), check: unblocked });
  await confirmClose.click();
  const next = page.getByRole("button", { name: L66.openNext[lang], exact: true });
  await until(page, async () => (await textOf(page.locator(".bar span").last())).includes(L66.closedStatus[lang]) && (await next.isEnabled()), `${tag} scene 91d: 2026-12 closed and [Open next period] enabled`);
  await next.click();
  // The app navigates to the opened month only after the open-next POST and forgetCompanyBooks resolve (close-commands.ts); a goto before that is overridden by it.
  await until(page, async () => (await hashOf(page)).includes("month=2027-01"), `${tag} scene 91e: the page followed [Open next period] to 2027-01`);
  const status = () => page.evaluate(async (path) => (await (await fetch(path)).json()).status, `/api/v1/companies/${encodeURIComponent(company)}/accruals/${id}`);
  await until(page, async () => (await status()) === "reversed", `${tag} scene 91e: opening 2027-01 reversed the accrual automatically`);
  await page.goto(`${base}/#/deferral-schedules/accruals/${id}?${new URLSearchParams({ company })}`);
  await page.locator("h2#accrual-detail").waitFor();
  const reversed = async () => {
    const facts = await textOf(accrualFacts(page));
    for (const figure of [L66.reversed[lang], "2026-12-31", "2027-01-01"]) must(facts.includes(figure), `${tag} scene 91e: the facts lack ${figure}: ${facts}`);
    must((await textOf(page.locator("section[aria-labelledby=accrual-detail]"))).includes(L66.reversalSource[lang]), `${tag} scene 91e: no reversal source line`);
    await mustBeOnScreen(page, page.locator("h2#accrual-detail"), `${tag} scene 91e accrual title`);
  };
  await until(page, async () => (await textOf(accrualFacts(page))).includes("2027-01-01"), `${tag} scene 91e the detail shows the reversal dated 2027-01-01`);
  await reversed();
  await shoot(page, combo, `91e-accrual-auto-reversed-${tag}`, { noBadge: noBadgeBecause("the accrual detail"), check: reversed });
}

// Scene 92 (FG32-B §5 case 5c): the April accrual of the close-block company is pending (May frozen); closing 2026-05 lists it with its reversal date and keeps [Confirm close] off.
async function accrualCloseBlock({ page, combo, tag }) {
  const lang = combo.lang;
  const company = accrualCompany(combo, "closeBlock");
  await page.goto(`${base}/#/period-close?${new URLSearchParams({ company, month: "2026-05" })}`);
  await page.getByRole("button", { name: L66.closePreview[lang], exact: true }).click();
  const alert = page.getByRole("alert").filter({ hasText: L66.blockTitle[lang] });
  await alert.waitFor();
  // Gate 2 run 8: the block list sits at y 929-1023, below the 900 px viewport; size the viewport to it and the disabled button (scene-local, like scene 71b).
  // Gate 2 run 9: the page above the list grew after the first measure (the viewport came out 946 px, the list still at y 929), so fit until the layout settles once the list text has rendered.
  await page.waitForFunction(() => document.body.innerText.includes("2026-05-01"));
  const confirmClose = page.getByRole("button", { name: L66.closeConfirm[lang], exact: true });
  // The checklist is lazy and fetches on its own; its terminal DOM is the list or the empty note (the error alert is not accepted).
  await page.locator(".close-checklist .close-checklist-list, .close-checklist .close-checklist-empty").first().waitFor({ state: "visible" });
  // The lazy checklist above the alert has now settled; keep the geometry check: fit until the lowest bottom is the same on two successive measures (at most 12 rounds, 250 ms apart).
  let previous = -1;
  let stable = 0;
  for (let round = 0; round < 12 && stable < 2; round += 1) {
    await fitViewport(page, [alert, confirmClose], `${tag} scene 92`);
    await page.waitForTimeout(250);
    let bottom = 0;
    for (const part of [alert, confirmClose]) {
      const box = await part.boundingBox();
      must(box !== null, `${tag} scene 92: a scene part has no box`);
      bottom = Math.max(bottom, Math.ceil(box.y + box.height));
    }
    stable = bottom === previous ? stable + 1 : 0;
    previous = bottom;
  }
  must(stable >= 2, `${tag} scene 92: the page layout did not settle`);
  const blocked = async () => {
    const text = await textOf(alert);
    for (const figure of ["2026-04", "2026-05-01"]) must(text.includes(figure), `${tag} scene 92: the block list lacks ${figure}: ${text}`);
    must(await page.getByRole("button", { name: L66.closeConfirm[lang], exact: true }).isDisabled(), `${tag} scene 92: [Confirm close] is enabled while an accrual is pending`);
    await mustBeOnScreen(page, alert, `${tag} scene 92 block list`);
  };
  await blocked();
  await shoot(page, combo, `92-close-blocked-by-accrual-${tag}`, { noBadge: noBadgeBecause("the period close page"), check: blocked });
}

// Scene 93 (FG32-A ✦ deferralSchedule): "✦ Interpret this schedule" on the schedule detail. The scope's exact answer text is not asserted (the whitelist is in the task book §10); the answer must exist and carry no company or account identifier.
async function scheduleInterpret({ page, combo, tag }) {
  const company = accrualCompany(combo, "ai");
  const id = seeded.accrualIds?.[combo.lang]?.schedule;
  must(id, `${tag} scene 93: the seed ids have no schedule id`);
  await page.goto(`${base}/#/deferral-schedules/${id}?${new URLSearchParams({ company })}`);
  await askInterpretation(page, combo, L66.explainSchedule);
  await shootInterpretation(page, combo, `93-schedule-interpret-${tag}`, {
    anchor: async () => {
      const title = page.locator("h2#deferral-detail");
      await mustBeOnScreen(page, title, `${tag} scene 93 schedule title`);
      must((await textOf(title)).includes("年度保险 / Annual insurance"), `${tag} scene 93: the page is not the seeded schedule: ${await textOf(title)}`);
      const facts = page.locator("dl.deferral-facts");
      await mustBeOnScreen(page, facts, `${tag} scene 93 schedule facts`);
      for (const figure of ["12,000.00", "2026-01-01", "2026-12-31"]) must((await textOf(facts)).includes(figure), `${tag} scene 93: the schedule facts lack ${figure}`);
    },
    checkAnswer: (answer) => must(answer.trim().length > 0, `${tag} scene 93: the ✦ answer is empty`),
    withheld: [company, "1123", "6602"],
  });
}

// Scene 94 (✦ journalEntry on the accrual journal): the posted accrual voucher opened by id; the answer's line count equals the rows of the journal's own table (as scene 22).
async function accrualJournalInterpret({ page, combo, tag }) {
  const company = accrualCompany(combo, "ai");
  const entry = seeded.accrualIds?.[combo.lang]?.accrualEntry;
  must(entry, `${tag} scene 94: the seed ids have no accrual journal id`);
  await page.goto(`${base}/#/journals?${new URLSearchParams({ company, id: entry })}`);
  const rows = ".jv-detail .jv-rows tbody tr";
  await page.locator(rows).first().waitFor();
  const lineCount = await rowCount(page, rows);
  await askInterpretation(page, combo, L.interpret);
  await revealBottom(page, page.locator(".jv-detail"));
  await shootInterpretation(page, combo, `94-accrual-journal-interpret-${tag}`, {
    anchor: async () => {
      await mustBeOnScreen(page, page.locator(".jv-detail h3"), `${tag} scene 94 journal heading`);
      const table = page.locator(".jv-detail .jv-rows");
      await mustBeOnScreen(page, table, `${tag} scene 94 journal line table`);
      for (const figure of ["1,200.00", "2241", "6610"]) must((await table.innerText()).includes(figure), `${tag} scene 94: the accrual journal lines lack ${figure}`);
    },
    checkAnswer: (answer) => {
      const quoted = combo.lang === "zh" ? new RegExp(`${lineCount} 行分录`, "u") : new RegExp(`records ${lineCount} lines`, "u");
      must(quoted.test(answer), `${tag} scene 94: the answer does not quote the ${lineCount} lines of the table: ${answer}`);
    },
  });
}

// Scene 95 (fallback): the accrual detail has no ✦ of its own; the app bar's Ask AI opens the panel, and the page offers no interpret button.
async function accrualAskAi({ page, combo, tag }) {
  const id = seeded.accrualIds?.[combo.lang]?.accrual;
  must(id, `${tag} scene 95: the seed ids have no accrual id`);
  await page.goto(`${base}/#/deferral-schedules/accruals/${id}?${new URLSearchParams({ company: accrualCompany(combo, "ai") })}`);
  await page.locator("h2#accrual-detail").waitFor();
  const noInterpret = async () => must((await page.getByRole("button", { name: new RegExp(L.interpret[combo.lang], "u") }).count()) === 0, `${tag} scene 95: the accrual page offers an interpret button`);
  const bare = async () => {
    await noInterpret();
    await mustBeOnScreen(page, page.locator("h2#accrual-detail"), `${tag} scene 95 accrual title`);
  };
  await bare();
  log.push({ step: `${tag} accrual ✦`, note: "no accrual-specific ✦ scope; the app-bar Ask AI is the entry" });
  await page.getByRole("button", { name: new RegExp(L.askAi[combo.lang], "u") }).first().click();
  await page.getByText(L.badge[combo.lang]).first().waitFor();
  // Gate 2 run 10: the ✦ panel is a modal dialog that covers the accrual title, so the shot checks the dialog, not the title.
  const opened = async () => {
    await noInterpret();
    await mustBeOnScreen(page, page.locator("dialog.ai-command"), `${tag} scene 95 ✦ panel`);
  };
  await opened();
  await shoot(page, combo, `95-accrual-ask-ai-${tag}`, { check: opened });
}

// Scene 96 (NAV-01c, D1199 §5): a sidebar search with no match offers "✦ Ask AI: <term>"; clicking it opens the ✦ panel with the term typed as the prompt. Selectors come from packages/web/src/app/nav-search.tsx and ai-command/command-bar.tsx; proven only at Gate 2.
const NO_MATCH = "zzqx";
async function sidebarAskAi({ page, combo, tag }) {
  await page.goto(accrualUrl(combo, "ai"));
  await page.locator("h2#accrual-list").waitFor();
  const box = page.locator(".nav-search input");
  await mustBeOnScreen(page, box, `${tag} scene 96 sidebar search box`);
  await box.fill(NO_MATCH);
  const results = page.locator(".nav-results");
  await results.waitFor();
  const ask = page.getByRole("button", { name: new RegExp(`✦ ${L.askAi[combo.lang]}[：:]\\s*${NO_MATCH}`, "u") });
  const none = async () => {
    await mustBeOnScreen(page, results, `${tag} scene 96 search results`);
    const text = await textOf(results);
    must(/（0）|\(0\)/u.test(text) && /没有匹配的页面|No matching pages/u.test(text), `${tag} scene 96: the search does not show zero results: ${text}`);
    await mustBeOnScreen(page, ask, `${tag} scene 96 ✦ Ask AI button`);
  };
  await none();
  await shoot(page, combo, `96a-sidebar-search-none-${tag}`, { noBadge: noBadgeBecause("the sidebar search before ✦ is opened"), check: none });
  await ask.click();
  const dialog = page.locator("dialog.ai-command");
  await dialog.waitFor();
  await page.getByText(L.badge[combo.lang]).first().waitFor();
  const opened = async () => {
    must(await dialog.isVisible(), `${tag} scene 96: the ✦ panel is not open`);
    await mustBeOnScreen(page, dialog, `${tag} scene 96 ✦ panel`);
    const typed = await page.locator("dialog.ai-command .ai-command-prompt input").inputValue();
    must(typed === NO_MATCH, `${tag} scene 96: the panel prompt is "${typed}", not the searched term`);
  };
  await opened();
  await shoot(page, combo, `96-sidebar-ask-ai-panel-${tag}`, { check: opened });
}

// ---- v0.45.0 scenes 97-100 (S69): FA-30 debt restructuring (FAMA-59) and the UI-18 step 1 blocked ✦ on the three asset pages ----
// Selectors and labels come from packages/web/src (debt-restructuring/*, fixed-assets/FixedAssetDepreciation.tsx, inventory/InventoryCosting.tsx, InventoryWriteDown.tsx) and are proven only by the gate-2 real-browser rehearsal (D1036 ①). With the panel closed no demo-AI badge is on screen, so those shots use noBadge with the reason in the log.
const DR_ROUTE = /^#\/debt-restructuring(\?|$)/u;
const L69 = {
  explainDr: both("解读债务重组", "Interpret the debt restructuring"),
  methodEquity: both("债务转为权益工具", "Debt converted to equity"),
  allowanceOver: both("坏账准备不能超过账面余额", "The allowance cannot exceed the balance."),
  loadSample: both("载入教学样例 FA-30", "Load teaching sample FA-30"),
};
// The ids sit on the <h4> headings; the amounts are in the table cells of the section they label (debt-restructuring-result.tsx).
const drCreditor = (page) => page.locator('section.dr-side[aria-labelledby="dr-creditor"]');
const drDebtor = (page) => page.locator('section.dr-side[aria-labelledby="dr-debtor"]');
/** The figures sit in a table cell of the side: each must be a cell and fully on screen (27(c)). */
async function sideFigures(page, side, tag, what, figures) {
  const cells = side.locator("td.num");
  for (const figure of figures) {
    const cell = cells.filter({ hasText: money(figure) });
    must((await cell.count()) >= 1, `${tag} ${what}: no amount cell carries ${figure}`);
    await mustBeOnScreen(page, cell, `${tag} ${what} cell ${figure}`);
  }
}

/** Opens FA-30 from the catalogue link; loads the sample only if the page opened without results. */
async function openDr({ page, combo, tag }) {
  await generate(page, combo);
  await openSample(page, combo, "FA-30");
  await recordArrival(page, tag, "FA-30", `catalogue link "${L.open[combo.lang]} FA-30" clicked`, DR_ROUTE);
  if ((await page.locator(".dr-results-body").count()) === 0) await page.getByRole("button", { name: L69.loadSample[combo.lang], exact: true }).click();
  await page.locator(".dr-results-body").first().waitFor();
}

// Scene 97 (FA-30, settled with assets): B 1,000,000.00, A 100,000.00, F 860,000.00, T 10,000.00, K 700,000.00. Creditor: carrying 900,000.00, cost 870,000.00, investment loss 40,000.00; debtor: other gain 300,000.00.
async function fa30Asset(args) {
  const { page, combo, tag } = args;
  await openDr(args);
  const shown = async () => {
    await mustBeOnScreen(page, drCreditor(page), `${tag} FA-30 creditor`);
    await mustBeOnScreen(page, drDebtor(page), `${tag} FA-30 debtor`);
    await sideFigures(page, drCreditor(page), tag, "FA-30 creditor", ["900,000.00", "870,000.00", "40,000.00"]);
    await sideFigures(page, drDebtor(page), tag, "FA-30 debtor", ["300,000.00"]);
    const creditor = await drCreditor(page).innerText();
    for (const figure of ["900,000.00", "870,000.00", "40,000.00"]) must(money(figure).test(creditor), `${tag} FA-30 creditor does not carry ${figure}: ${creditor}`);
    const debtor = await drDebtor(page).innerText();
    must(money("300,000.00").test(debtor), `${tag} FA-30 debtor does not carry 300,000.00: ${debtor}`);
  };
  await revealTop(page, drCreditor(page));
  await shown();
  await shoot(page, combo, `97-fa30-asset-${tag}`, { noBadge: "the ✦ panel is closed, no AI content is on screen", keepScroll: true, check: shown });
}

// Scene 98 (FA-30, debt converted to equity): N 200,000 shares, par 1.00, price 4.30: the creditor's equity investment 870,000.00; the debtor's share capital 200,000.00, premium 660,000.00 and investment income 140,000.00.
async function fa30Equity(args) {
  const { page, combo, tag } = args;
  await openDr(args);
  await page.getByRole("radio", { name: L69.methodEquity[combo.lang] }).check();
  for (const [field, value] of [["shares", "200000"], ["parValue", "1.00"], ["sharePrice", "4.30"]]) await page.locator(`#dr-${field}`).fill(value);
  const shown = async () => {
    await mustBeOnScreen(page, drDebtor(page), `${tag} FA-30 equity debtor`);
    await sideFigures(page, drDebtor(page), tag, "FA-30 equity debtor", ["200,000.00", "660,000.00", "140,000.00"]);
    await sideFigures(page, drCreditor(page), tag, "FA-30 equity creditor", ["870,000.00"]);
    const debtor = await drDebtor(page).innerText();
    for (const figure of ["200,000.00", "660,000.00", "140,000.00"]) must(money(figure).test(debtor), `${tag} FA-30 equity debtor does not carry ${figure}: ${debtor}`);
    const creditor = await drCreditor(page).innerText();
    must(money("870,000.00").test(creditor), `${tag} FA-30 equity creditor does not carry 870,000.00: ${creditor}`);
  };
  // Readiness is the rendered figures only; the viewport is checked after revealTop, so a result below the fold cannot stall the poll.
  await until(page, async () => {
    const debtor = await drDebtor(page).innerText();
    return ["200,000.00", "660,000.00", "140,000.00"].every((figure) => money(figure).test(debtor));
  }, `${tag} FA-30 equity figures`);
  await revealTop(page, drCreditor(page));
  await mustBeOnScreen(page, drCreditor(page), `${tag} FA-30 equity creditor`);
  await shown();
  await shoot(page, combo, `98-fa30-equity-${tag}`, { noBadge: "the ✦ panel is closed, no AI content is on screen", keepScroll: true, check: shown });
}

// Scene 98b (FA-30, allowance above the balance): the field error shows, the results are hidden and the ✦ opener is blocked with its title.
async function fa30CrossField(args) {
  const { page, combo, tag } = args;
  await openDr(args);
  const opener = page.getByRole("button", { name: new RegExp(L69.explainDr[combo.lang], "u") });
  await page.locator("#dr-allowance").fill("1000000.01");
  const issue = page.locator('span[role="alert"]').filter({ hasText: L69.allowanceOver[combo.lang] });
  await issue.first().waitFor();
  await until(page, async () => (await page.locator(".dr-results-body").count()) === 0 && (await opener.getAttribute("aria-disabled")) === "true", `${tag} FA-30 results hidden and ✦ blocked`);
  const shown = async () => {
    await mustBeOnScreen(page, issue, `${tag} FA-30 allowance error`);
    must((await page.locator(".dr-results-body").count()) === 0, `${tag} FA-30 still shows results`);
    must((await opener.getAttribute("aria-disabled")) === "true", `${tag} FA-30 ✦ is not blocked`);
    must((await opener.getAttribute("title")) === L65.fixInputs[combo.lang], `${tag} FA-30 ✦ blocked title is not "${L65.fixInputs[combo.lang]}"`);
  };
  await fitViewport(page, [issue.first(), opener], `${tag} FA-30 allowance`);
  await shown();
  log.push({ step: `${tag} FA-30 allowance error`, error: await issue.first().innerText() });
  await shoot(page, combo, `98b-fa30-cross-field-${tag}`, { noBadge: "the ✦ is blocked, its panel and badge are closed", keepScroll: true, check: shown });
}

// Scene 99 (FA-30 ✦): the demo answer quotes the claim, the creditor's cost and carrying amount and both gain or loss sentences.
function fa30Interpret(args) {
  return calculatorInterpret(args, {
    id: "FA-30", figure: money("900,000.00"), explain: L69.explainDr, name: "99-fa30-interpret", route: DR_ROUTE, still: true,
    anchor: (page) => drCreditor(page),
    // The answer must carry the direction and the account, not only the numbers (credit to other income for the debtor, debit to investment income for the creditor).
    answerFigure: (combo) => [plain("1000000.00"), plain("870000.00"), plain("900000.00"), ...(combo.lang === "zh"
      ? [/(?<![\d.,])40,?000(?:\.00)? 借记投资收益/u, /(?<![\d.,])300,?000(?:\.00)? 贷记其他收益—债务重组收益/u]
      : [/(?<![\d.,])40,?000(?:\.00)?[^.]{0,120}debited to investment income/u, /(?<![\d.,])300,?000(?:\.00)?[^.]{0,120}credited to other income \(debt restructuring gains\)/u])],
    also: async (page, _combo, tag) => {
      await mustBeOnScreen(page, drDebtor(page), `${tag} FA-30 debtor`);
      await sideFigures(page, drDebtor(page), tag, "FA-30 debtor", ["300,000.00"]);
      await sideFigures(page, drCreditor(page), tag, "FA-30 creditor", ["900,000.00", "870,000.00", "40,000.00"]);
    },
  });
}

/** UI-18 step 1: an input is emptied, the results go, the ✦ opener stays focusable but aria-disabled with the visible reason as its title, and a click opens nothing. */
async function uiBlocked({ page, combo, tag }, { id, route, field, explain, noteId, noteSelector = `#${noteId}`, name, value = "" }) {
  await generate(page, combo);
  await openSample(page, combo, id);
  await recordArrival(page, tag, id, `catalogue link "${L.open[combo.lang]} ${id}" clicked`, route);
  const opener = page.getByRole("button", { name: new RegExp(explain[combo.lang], "u") });
  await opener.first().waitFor();
  await page.locator(field).fill(value);
  const note = page.locator(noteSelector);
  await until(page, async () => (await opener.first().getAttribute("aria-disabled")) === "true" && (await note.count()) === 1, `${tag} ${id} ✦ blocked`);
  const shown = async () => {
    await mustBeOnScreen(page, note, `${tag} ${id} blocked reason`);
    await mustBeOnScreen(page, opener, `${tag} ${id} blocked ✦`);
    must((await opener.first().getAttribute("aria-disabled")) === "true", `${tag} ${id} ✦ is not blocked`);
    const reason = (await note.innerText()).replace(/\s+/gu, " ").trim();
    must(reason !== "" && (await opener.first().getAttribute("title")) === reason, `${tag} ${id} ✦ title is not the visible reason "${reason}"`);
  };
  await fitViewport(page, [opener.first(), note], `${tag} ${id} blocked ✦`);
  await shown();
  // The button is focusable (UI-18): focus it for real. A plain click would wait for it to be enabled, so the click is forced.
  await opener.first().focus();
  must(await opener.first().evaluate((element) => document.activeElement === element), `${tag} ${id} the blocked ✦ did not take focus`);
  await opener.first().click({ force: true });
  must((await opener.first().getAttribute("aria-expanded")) !== "true", `${tag} ${id} a blocked ✦ opened its panel`);
  must((await page.locator("aside.ai-interpret").count()) === 0, `${tag} ${id} a blocked ✦ opened an empty panel`);
  must((await page.locator(".ai-interpret article.ai-result").count()) === 0, `${tag} ${id} a blocked ✦ opened an interpretation`);
  log.push({ step: `${tag} ${id} blocked`, reason: (await note.innerText()).replace(/\s+/gu, " ").trim() });
  await shoot(page, combo, `${name}-${tag}`, { noBadge: "the ✦ is blocked, its panel and badge are closed", keepScroll: true, check: shown });
}

// Scenes 100, 100b, 100c (UI-18 step 1): FA-20 depreciation, FA-8 inventory costing and FA-9 write-down, each with one input emptied.
const fa20Blocked = (args) => uiBlocked(args, { id: "FA-20", route: /^#\/fixed-asset-depreciation(\?|$)/u, field: "#depreciation-cost", explain: L.explainFa20, noteId: "depreciation-blocked", name: "100-ui18-depreciation-blocked" });
const fa8Blocked = (args) => uiBlocked(args, { id: "FA-8", route: /^#\/inventory-costing(\?|$)/u, field: "#inventory-costing-openingQuantity", explain: L.explain8Inv, noteId: "inventory-costing-blocked", name: "100b-ui18-costing-blocked" });
const fa9Blocked = (args) => uiBlocked(args, { id: "FA-9", route: /^#\/inventory-write-down(\?|$)/u, field: "#write-down-1-cost", explain: L.explain9Wd, noteId: "write-down-blocked", name: "100c-ui18-write-down-blocked" });

// Scenes 100d-100j (UI-18 step 2, D1237): the seven finance pages, each with one input emptied. Selectors come from packages/web/src and are proven only by the gate-2 real-browser rehearsal (D1036 ①).
const fa15Blocked = (args) => uiBlocked(args, { id: "FA-15", route: /^#\/debt-investment(\?|$)/u, field: "#debt-investment-faceValue", explain: L.explainFa15, noteId: "debt-investment-blocked", name: "100d-ui18-debt-investment-blocked" });
const fa16Blocked = (args) => uiBlocked(args, { id: "FA-16", route: /^#\/fvoci-debt(\?|$)/u, field: "#fvoci-debt-faceValue", explain: L.explainFa16, noteId: "fvoci-debt-blocked", name: "100e-ui18-fvoci-debt-blocked" });
const fa17Blocked = (args) => uiBlocked(args, { id: "FA-17", route: /^#\/fair-value-investment(\?|$)/u, field: "#fair-value-investment-purchasePrice", explain: L.explainFa17, noteId: "fair-value-investment-blocked", name: "100f-ui18-fair-value-investment-blocked" });
const fa18Blocked = (args) => uiBlocked(args, { id: "FA-18", route: /^#\/expected-credit-loss(\?|$)/u, field: "#expected-credit-loss-faceValue", explain: L.explainFa18, noteId: "expected-credit-loss-blocked", name: "100g-ui18-expected-credit-loss-blocked" });
const fa19Blocked = (args) => uiBlocked(args, { id: "FA-19", route: /^#\/bond-payable(\?|$)/u, field: "#bond-payable-faceValue", explain: L.explainFa19, noteId: "bond-payable-blocked", name: "100h-ui18-bond-payable-blocked" });
const fa12Blocked = (args) => uiBlocked(args, { id: "FA-12", route: /^#\/equity-method(\?|$)/u, field: "#equity-method-cost", explain: L.explainFa12, noteId: "equity-method-blocked", name: "100i-ui18-equity-method-blocked" });
const fa13Blocked = (args) => uiBlocked(args, { id: "FA-13", route: /^#\/consolidation-elimination(\?|$)/u, field: "#consolidation-cost", explain: L.explainFa13, noteId: "consolidation-blocked", name: "100j-ui18-consolidation-blocked" });

// ---- v0.45.0 scenes 101-102 (D1237): MA-25 credit policy decision (FAMA-60) and MA-26 optimal cash balance (FAMA-61) ----
const CP_ROUTE = /^#\/management\/credit-policy(\?|$)/u;
const OCB_ROUTE = /^#\/management\/optimal-cash-balance(\?|$)/u;
const L70 = {
  explainCp: both("解读信用政策决策", "Interpret the credit policy decision"),
  explainOcb: both("解读最佳现金持有量", "Interpret the optimal cash balance"),
};
const cpTable = (page) => page.locator("table.cp-table").first();
const ocbTable = (page) => page.locator("table.ocb-table").first();

// Scene 101 (MA-25): v 60.00, k 12.00; current 24,000,000.00 / 30 days, proposed 30,000,000.00 / 35 days. Pre-tax profit 8,776,000.00 against 10,440,000.00, difference 1,664,000.00. 101b: the proposed collection days become 40, so interest is 240,000.00 and the proposed profit 10,410,000.00, with the stale hint.
async function ma25CreditPolicy(args) {
  const results = cpTable(args.page);
  const shown = async () => {
    const text = await results.innerText();
    for (const figure of ["9,600,000.00", "12,000,000.00", "2,400,000.00", "300,000.00", "8,776,000.00", "10,440,000.00", "1,664,000.00"]) must(text.includes(figure), `${args.tag} MA-25 table does not carry ${figure}: ${text}`);
  };
  await calculatorInterpret(args, { id: "MA-25", figure: money("10,440,000.00"), explain: L70.explainCp, name: "101-ma25-credit-policy", route: CP_ROUTE, answerFigure: [plain("8776000.00"), plain("10440000.00"), plain("2400000.00"), plain("300000.00")], anchor: () => results, also: shown, still: true });
  await staleAfterEdit(args, { id: "MA-25", field: "#cp-proposed-collectionDays", value: "40", part: results, region: args.page.locator(".cp-results-body"), name: "101b-ma25-credit-policy-stale", after: ["240,000.00", "10,410,000.00"] });
}

// Scene 102 (MA-26): T 360,000.00, F 300.00, K 6.00, C0 100,000.00. C* 60,000.00 costs 3,600.00 (1,800.00 + 1,800.00); the current 100,000.00 costs 4,080.00. 102b: C0 becomes 40,000.00, so the current total is 3,900.00, with the stale hint.
async function ma26OptimalCash(args) {
  const results = ocbTable(args.page);
  const shown = async () => {
    const text = await results.innerText();
    for (const figure of ["60,000.00", "1,800.00", "3,600.00", "100,000.00", "4,080.00"]) must(text.includes(figure), `${args.tag} MA-26 table does not carry ${figure}: ${text}`);
  };
  await calculatorInterpret(args, { id: "MA-26", figure: money("3,600.00"), explain: L70.explainOcb, name: "102-ma26-optimal-cash-balance", route: OCB_ROUTE, answerFigure: [plain("60000.00"), plain("3600.00"), plain("100000.00"), plain("4080.00")], anchor: () => results, also: shown, still: true });
  await staleAfterEdit(args, { id: "MA-26", field: "#ocb-currentBalance", value: "40000.00", part: results, region: args.page.locator(".ocb-results-body"), name: "102b-ma26-optimal-cash-balance-stale", after: ["3,900.00"] });
}

// ---- v0.47.0 scenes 103-110: FA-31, FA-32, FA-33 and MA-27 (FAMA-62..65), UI-18 steps 3 and 4, UI-19 and UI-20. Ids, labels and classes come from packages/web/src/{nonmonetary-exchange,fx-statement-translation,held-for-sale,financial-leverage}; proven only by the gate-2 real-browser rehearsal (D1036 ①). ----
const NE_ROUTE = /^#\/nonmonetary-exchange(\?|$)/u;
const FST_ROUTE = /^#\/fx-statement-translation(\?|$)/u;
const HFS_ROUTE = /^#\/held-for-sale(\?|$)/u;
const FLV_ROUTE = /^#\/management\/financial-leverage(\?|$)/u;
const L71 = {
  explainNe: both("解读非货币性资产交换", "Interpret the non-monetary asset exchange"),
  explainFst: both("解读外币报表折算", "Interpret the foreign-currency statement translation"),
  explainHfs: both("解读持有待售资产", "Interpret the asset held for sale"),
  explainFlv: both("解读财务杠杆与无差别点", "Interpret the leverage and EPS indifference point"),
};
/** The figures each sit in the text of the results element; a missing one names the scene. */
const resultFigures = (results, what, figures) => async (page, _combo, tag) => {
  const text = await results(page).innerText();
  for (const figure of figures) must(text.includes(figure), `${tag} ${what} does not carry ${figure}: ${text}`);
};
const neResults = (page) => page.locator(".ne-results-body");
const fstResults = (page) => page.locator(".fst-results-body");
const hfsResults = (page) => page.locator(".hfs-results-body");
const flvResults = (page) => page.locator(".flv-results-body");

// Scene 103 (FA-31): carrying 600,000.00, fair value 750,000.00, boot paid 50,000.00, fees 10,000.00; cost 810,000.00, gain 150,000.00, boot ratio 6.25%. 103b: the fees become 20,000.00, so the cost is 820,000.00, with the stale hint.
async function fa31NonmonetaryExchange(args) {
  const results = neResults(args.page).locator("table").first();
  await calculatorInterpret(args, { id: "FA-31", figure: money("810,000.00"), explain: L71.explainNe, name: "103-fa31-nonmonetary-exchange", route: NE_ROUTE, answerFigure: [plain("600000.00"), plain("750000.00"), plain("810000.00"), plain("150000.00"), plain("6.25")], anchor: () => results, also: resultFigures(neResults, "FA-31 result", ["810,000.00", "150,000.00", "6.25"]), still: true });
  await staleAfterEdit(args, { id: "FA-31", field: "#ne-fees", value: "20000.00", part: results, region: neResults(args.page), name: "103b-fa31-nonmonetary-exchange-stale", after: ["820,000.00"] });
}

// Scene 104 (FA-32): assets 2,000,000.00 at 7.1000, average rate 7.0500: net profit 1,057,500.00, closing retained earnings 1,402,500.00, difference 165,000.00, closing translation difference 317,500.00. 104b: the average rate becomes 7.0000, so the net profit is 1,050,000.00 and the retained earnings 1,395,000.00, with the stale hint.
async function fa32FxTranslation(args) {
  const results = fstResults(args.page).locator("table").first();
  await calculatorInterpret(args, { id: "FA-32", figure: money("1,402,500.00"), explain: L71.explainFst, name: "104-fa32-fx-translation", route: FST_ROUTE, answerFigure: [plain("14200000.00"), plain("1057500.00"), plain("1402500.00"), plain("165000.00"), plain("317500.00")], anchor: () => results, also: resultFigures(fstResults, "FA-32 result", ["14,200,000.00", "1,057,500.00", "1,402,500.00", "165,000.00", "317,500.00"]), still: true });
  await staleAfterEdit(args, { id: "FA-32", field: "#fst-averageRate", value: "7.0000", part: results, region: fstResults(args.page), name: "104b-fa32-fx-translation-stale", after: ["1,395,000.00"] });
}

// Scene 105 (FA-33): book value 550,000.00, written down by 50,000.00 to 500,000.00, then 25,000.00 reversed to a closing 525,000.00. 105b: the closing fair value becomes 560,000.00, so the closing net amount is 545,000.00, with the stale hint.
async function fa33HeldForSale(args) {
  const results = hfsResults(args.page).locator("table").first();
  await calculatorInterpret(args, { id: "FA-33", figure: money("525,000.00"), explain: L71.explainHfs, name: "105-fa33-held-for-sale", route: HFS_ROUTE, answerFigure: [plain("50000.00"), plain("500000.00"), plain("25000.00"), plain("525000.00")], anchor: () => results, also: resultFigures(hfsResults, "FA-33 result", ["550,000.00", "50,000.00", "500,000.00", "25,000.00", "525,000.00"]), still: true });
  await staleAfterEdit(args, { id: "FA-33", field: "#hfs-closingFairValue", value: "560000.00", part: results, region: hfsResults(args.page), name: "105b-fa33-held-for-sale-stale", after: ["545,000.00"] });
}

// Scene 106 (MA-27): EBIT 1,600,000.00, operating leverage 1.88; plan A (equity) EPS 0.8125, plan B (debt) EPS 0.8250; indifference EBIT 1,500,000.00 at EPS 0.7500. 106b: the tax rate becomes 40.00, so the EPS are 0.6375 and 0.6450, with the stale hint.
async function ma27FinancialLeverage(args) {
  const results = flvResults(args.page).locator("table").nth(1);
  await calculatorInterpret(args, { id: "MA-27", figure: /0\.8125/u, explain: L71.explainFlv, name: "106-ma27-financial-leverage", route: FLV_ROUTE, answerFigure: [plain("1600000.00"), plain("1.88"), plain("0.8125"), plain("0.8250"), plain("1500000.00"), plain("0.7500")], anchor: () => results, also: resultFigures(flvResults, "MA-27 result", ["1,600,000.00", "1.88", "0.8125", "0.8250", "1,500,000.00", "0.7500"]), still: true });
  await staleAfterEdit(args, { id: "MA-27", field: "#flv-taxRate", value: "40.00", part: results, region: flvResults(args.page), name: "106b-ma27-financial-leverage-stale", after: ["0.6375", "0.6450"] });
}

// Scenes 107, 107b (UI-18 step 3): FA-14 lease liability and FA-10 profit appropriation, each with one input emptied.
const fa14Blocked = (args) => uiBlocked(args, { id: "FA-14", route: /^#\/lease-liability(\?|$)/u, field: "#lease-liability-payment", explain: L.explainFa14, noteId: "lease-liability-blocked", name: "107-ui18-lease-liability-blocked" });
const fa10Blocked = (args) => uiBlocked(args, { id: "FA-10", route: /^#\/profit-appropriation(\?|$)/u, field: "#appropriation-netProfit", explain: L.explain10Pa, noteId: "appropriation-blocked", name: "107b-ui18-appropriation-blocked" });

// Scenes 108, 108b (UI-18 step 4): FA-11 with a negative taxable income (accounting profit -5,000,000.00; the ✦ stays closed and says why) and FA-7 bad-debt allowance with the existing allowance emptied.
const fa11LossBlocked = (args) => uiBlocked(args, { id: "FA-11", route: /^#\/deferred-tax(\?|$)/u, field: "#deferred-tax-accountingProfit", value: "-5000000.00", explain: L.explainFa11, noteId: "deferred-tax-blocked", name: "108-ui18-deferred-tax-loss-blocked" });
const fa7Blocked = (args) => uiBlocked(args, { id: "FA-7", route: /^#\/bad-debt-allowance(\?|$)/u, field: "#bad-debt-existingAllowance", explain: L.explain7Bad, noteId: "bad-debt-blocked", name: "108b-ui18-bad-debt-blocked" });

// Scene 109 (UI-19): MA-27 is blocked in company A, the app moves to company DEFAULT and back to A; the ✦ is still blocked and no panel or interpretation has come back.
async function ui19RoundTrip({ page, combo, tag }) {
  const id = "MA-27";
  await generate(page, combo);
  await openSample(page, combo, id);
  await recordArrival(page, tag, id, `catalogue link "${L.open[combo.lang]} ${id}" clicked`, FLV_ROUTE);
  const opener = page.getByRole("button", { name: new RegExp(L71.explainFlv[combo.lang], "u") });
  await opener.first().waitFor();
  const company = /[?&]company=([^&]+)/u.exec(await page.evaluate(() => location.hash))?.[1];
  must(company !== undefined && company !== "DEFAULT", `${tag} ${id} the sample company is not in the hash`);
  await page.locator("#flv-existingInterest").fill("");
  await until(page, async () => (await opener.first().getAttribute("aria-disabled")) === "true", `${tag} ${id} ✦ blocked in company A`);
  await page.goto(`${base}/#/management/financial-leverage?company=DEFAULT`);
  await page.goto(`${base}/#/management/financial-leverage?company=${company}`);
  await opener.first().waitFor();
  const kept = async () => {
    await mustBeOnScreen(page, opener, `${tag} ${id} ✦ after A -> B -> A`);
    must((await opener.first().getAttribute("aria-disabled")) === "true", `${tag} ${id} the ✦ is not blocked after A -> B -> A`);
    must((await page.locator("aside.ai-interpret").count()) === 0, `${tag} ${id} a panel came back after A -> B -> A`);
    must((await page.locator(".ai-interpret article.ai-result").count()) === 0, `${tag} ${id} an interpretation came back after A -> B -> A`);
  };
  await fitViewport(page, [opener.first()], `${tag} ${id} round trip`);
  await kept();
  log.push({ step: `${tag} ${id} round trip`, company, hash: await page.evaluate(() => location.hash) });
  await shoot(page, combo, `109-ui19-company-round-trip-${tag}`, { noBadge: "the ✦ is blocked, its panel and badge are closed", keepScroll: true, check: kept });
}

// Scene 110 (UI-20): the catalogue is grouped by FA / MA and by chapter. Two section titles carry the counts (35 FA, 28 MA), chapter header rows follow, and the 63 sample rows are still the rows of scene 01.
async function ui20GroupedCatalogue({ page, combo, tag }) {
  const table = await generate(page, combo);
  const sections = page.locator("h4.textbook-section-title");
  const chapters = table.locator("th.textbook-chapter-title");
  const grouped = async () => {
    must((await sections.count()) === 2, `${tag} the catalogue does not have two section titles`);
    const [fa, ma] = [(await sections.nth(0).innerText()).replace(/\s+/gu, " "), (await sections.nth(1).innerText()).replace(/\s+/gu, " ")];
    must(/FA/u.test(fa) && /35/u.test(fa), `${tag} the FA section title is "${fa}"`);
    must(/MA/u.test(ma) && /28/u.test(ma), `${tag} the MA section title is "${ma}"`);
    must((await chapters.count()) >= 2, `${tag} the catalogue has no chapter header rows`);
    must((await chapters.filter({ hasText: "外币折算" }).count()) >= 1, `${tag} the FX translation chapter header is missing`);
    must((await table.locator(SAMPLE_ROWS).count()) === CATALOGUE_ROWS, `${tag} the grouped catalogue is not ${CATALOGUE_ROWS} sample rows`);
  };
  await grouped();
  await page.getByRole("button", { name: new RegExp(L.explain[combo.lang], "u") }).first().click();
  await page.getByText(L.badge[combo.lang]).first().waitFor();
  await sections.first().scrollIntoViewIfNeeded();
  const onScreen = async () => {
    await grouped();
    await mustBeOnScreen(page, sections.first(), `${tag} first section title`);
    await mustBeOnScreen(page, chapters.first(), `${tag} first chapter header`);
  };
  await onScreen();
  log.push({ step: `${tag} grouped catalogue`, sections: [await sections.nth(0).innerText(), await sections.nth(1).innerText()], chapters: await chapters.count() });
  await shoot(page, combo, `110-ui20-grouped-catalogue-${tag}`, { keepScroll: true, check: onScreen });
}

// ---- v0.47.0 scenes 111-115: FA-34, FA-35, MA-28 (FAMA-66..68), UI-18 steps 5 and 6, UI-21. Ids, labels and classes come from packages/web/src/{subsequent-events,error-correction,dividend-policy,management,companies}; proven only by the gate-2 real-browser rehearsal (D1036 ①). ----
const SEV_ROUTE = /^#\/subsequent-events(\?|$)/u;
const ERC_ROUTE = /^#\/error-correction(\?|$)/u;
const DVP_ROUTE = /^#\/management\/dividend-policy(\?|$)/u;
const L72 = {
  explainSev: both("解读日后调整事项", "Interpret the event after the reporting period"),
  explainErc: both("解读前期差错更正", "Interpret the prior-period error correction"),
  explainDvp: both("解读股利政策", "Interpret the dividend policies"),
};
const sevResults = (page) => page.locator(".sev-results-body");
const ercResults = (page) => page.locator(".erc-results-body");
const dvpResults = (page) => page.locator(".dvp-results-body");

// Scene 111 (FA-34): provision 800,000.00, judgment 1,000,000.00, tax 25.00%, reserve 10.00%: loss 200,000.00, tax 50,000.00, net profit 150,000.00, reserve 15,000.00, retained earnings 135,000.00. 111b: the judgment becomes 1,200,000.00, so the loss is 400,000.00, with the stale hint.
async function fa34SubsequentEvents(args) {
  const results = sevResults(args.page).locator("table").first();
  await calculatorInterpret(args, { id: "FA-34", figure: money("150,000.00"), explain: L72.explainSev, name: "111-fa34-subsequent-events", route: SEV_ROUTE, answerFigure: [plain("800000.00"), plain("1000000.00"), plain("150000.00"), plain("135000.00")], anchor: () => results, also: resultFigures(sevResults, "FA-34 result", ["200,000.00", "50,000.00", "150,000.00", "15,000.00", "135,000.00"]), still: true });
  await staleAfterEdit(args, { id: "FA-34", field: "#sev-settlement", value: "1200000.00", part: results, region: sevResults(args.page), name: "111b-fa34-subsequent-events-stale", after: ["400,000.00"] });
}

// Scene 112 (FA-35): recorded 0.00, correct 500,000.00, material: expense 500,000.00, tax 125,000.00, net profit 375,000.00, reserve 37,500.00, retained earnings 337,500.00. 112b: the correct expense becomes 400,000.00, so the net profit is 300,000.00, with the stale hint.
async function fa35ErrorCorrection(args) {
  const results = ercResults(args.page).locator("table").first();
  await calculatorInterpret(args, { id: "FA-35", figure: money("337,500.00"), explain: L72.explainErc, name: "112-fa35-error-correction", route: ERC_ROUTE, answerFigure: [plain("500000.00"), plain("375000.00"), plain("337500.00")], anchor: () => results, also: resultFigures(ercResults, "FA-35 result", ["500,000.00", "125,000.00", "375,000.00", "37,500.00", "337,500.00"]), still: true });
  await staleAfterEdit(args, { id: "FA-35", field: "#erc-correctExpense", value: "400000.00", part: results, region: ercResults(args.page), name: "112b-fa35-error-correction-stale", after: ["300,000.00"] });
}

// Scene 113 (MA-28): net income 2,000,000.00, capital needed 1,800,000.00, equity share 60.00%, payout 40.00%: residual dividend 920,000.00, fixed dividend 800,000.00, difference 120,000.00. 113b: the net income becomes 1,000,000.00, so no residual dividend is paid and 80,000.00 must be raised externally, with the stale hint.
async function ma28DividendPolicy(args) {
  const results = dvpResults(args.page).locator("table").first();
  await calculatorInterpret(args, { id: "MA-28", figure: money("920,000.00"), explain: L72.explainDvp, name: "113-ma28-dividend-policy", route: DVP_ROUTE, answerFigure: [plain("2000000.00"), plain("1800000.00"), plain("1080000.00"), plain("1200000.00")], anchor: () => results, also: resultFigures(dvpResults, "MA-28 result", ["920,000.00", "800,000.00", "120,000.00"]), still: true });
  await staleAfterEdit(args, { id: "MA-28", field: "#dvp-netIncome", value: "1000000.00", part: results, region: dvpResults(args.page), name: "113b-ma28-dividend-policy-stale", after: ["80,000.00"] });
}

/** Chooses the other branch of a yes/no input, then waits until the page shows `claim` in its results (the table and the claims follow the choice). */
const chooseBranch = (select, value, results, claim) => async (page) => {
  await page.locator(select).selectOption(value);
  await until(page, async () => claim.test(await results(page).innerText()), `${select} = ${value}: the results do not carry ${claim}`);
};

// Scene 111c (FA-34): the condition did not exist at the reporting date, a non-adjusting event: every effect is 0.00 and the page only says it is disclosed in the notes. The answer repeats the typed provision and judgment and the same claim.
async function fa34NonAdjusting(args) {
  const results = sevResults(args.page).locator("table").first();
  const claim = /非调整事项|non-adjusting event/u;
  const claimShown = async (page) => must(claim.test(await sevResults(page).locator(".sev-claim").first().innerText()), `${args.tag} FA-34 non-adjusting: the first claim is not the non-adjusting one`);
  await calculatorInterpret(args, { id: "FA-34", figure: money("0.00"), explain: L72.explainSev, name: "111c-fa34-non-adjusting", route: SEV_ROUTE, answerFigure: [plain("800000.00"), plain("1000000.00"), claim], anchor: () => results, also: claimShown, still: true, setup: chooseBranch("#sev-conditionExisted", "no", sevResults, claim) });
}

// Scene 112c (FA-35): an immaterial error is corrected in the current period: the expense 500,000.00, tax 125,000.00 and net profit 375,000.00 stay, the two opening adjustments are 0.00, and the claim says the error is not restated.
async function fa35Immaterial(args) {
  const results = ercResults(args.page).locator("table").first();
  const claim = /不重要|immaterial/u;
  const claimShown = async (page) => {
    must(claim.test(await ercResults(page).locator(".erc-claim").first().innerText()), `${args.tag} FA-35 immaterial: the first claim is not the immaterial one`);
    for (const figure of ["500,000.00", "125,000.00", "375,000.00", "0.00"]) must((await ercResults(page).innerText()).includes(figure), `${args.tag} FA-35 immaterial: the results do not carry ${figure}`);
  };
  await calculatorInterpret(args, { id: "FA-35", figure: money("375,000.00"), explain: L72.explainErc, name: "112c-fa35-immaterial", route: ERC_ROUTE, answerFigure: [plain("500000.00"), plain("375000.00"), claim], anchor: () => results, also: claimShown, still: true, setup: chooseBranch("#erc-material", "no", ercResults, claim) });
}

// Scenes 111d and 112d (UI-18 step 5): FA-34 and FA-35 with one input emptied; their blocked reason is the first note under the results heading.
const sevBlocked = (args) => uiBlocked(args, { id: "FA-34", route: SEV_ROUTE, field: "#sev-recognisedProvision", explain: L72.explainSev, noteSelector: "section.sev-results > p.sev-note:first-of-type", name: "111d-fa34-blocked" });
const ercBlocked = (args) => uiBlocked(args, { id: "FA-35", route: ERC_ROUTE, field: "#erc-recordedExpense", explain: L72.explainErc, noteSelector: "section.erc-results > p.erc-note:first-of-type", name: "112d-fa35-blocked" });

// Scene 114 (UI-18 steps 5 and 6): the eight decision and costing pages, each with its first input emptied. The first input of the inputs section is the one emptied, so one table row covers every page.
const STEP56 = [
  { id: "MA-9", slug: "special-order", route: /^#\/management\/special-order(\?|$)/u, explain: both("让 AI 解读这项决策", "Ask AI to interpret this decision") },
  { id: "MA-10", slug: "make-or-buy", route: /^#\/management\/make-or-buy(\?|$)/u, explain: both("让 AI 解读这项决策", "Ask AI to interpret this decision") },
  { id: "MA-11", slug: "keep-or-drop", route: /^#\/management\/keep-or-drop(\?|$)/u, explain: both("让 AI 解读这项决策", "Ask AI to interpret this decision") },
  { id: "MA-12", slug: "product-mix", route: /^#\/management\/product-mix(\?|$)/u, explain: both("让 AI 解读产品组合", "Ask AI to interpret this product mix") },
  { id: "MA-7", slug: "activity-costing", route: /^#\/management\/activity-costing(\?|$)/u, explain: both("让 AI 解读这组对照", "Ask AI to interpret this comparison") },
  { id: "MA-8", slug: "process-costing", route: /^#\/management\/process-costing(\?|$)/u, explain: both("让 AI 解读这张对照表", "Ask AI to interpret this comparison") },
  { id: "MA-15", slug: "job-costing", route: /^#\/management\/job-costing(\?|$)/u, explain: both("解读这组订单成本", "Explain these job costs") },
  { id: "MA-16", slug: "variable-costing", route: /^#\/management\/variable-costing(\?|$)/u, explain: both("解读两法利润差额", "Explain the profit difference") },
];
async function ui18Step56Blocked(args) {
  for (const [index, page] of STEP56.entries()) {
    const field = `section[aria-labelledby="${page.slug}-inputs"] input >> nth=0`;
    await uiBlocked(args, { id: page.id, route: page.route, field, explain: page.explain, noteId: `${page.slug}-blocked`, name: `114${"abcdefgh"[index]}-ui18-${page.slug}-blocked` });
  }
}

/** Where the ✦ column ends against the card and the AI panel (UI-21): the header and the first row's button, the card's scroll, the panel's left edge. */
const starColumn = (wrap) =>
  wrap.evaluate((element) => {
    /* starColumnFit */
    const head = element.querySelector("thead th:last-child").getBoundingClientRect();
    const button = element.querySelector("td:last-child > .btn").getBoundingClientRect();
    const panel = document.querySelector("aside.ai-interpret");
    return { right: Math.max(head.right, button.right), cardRight: element.getBoundingClientRect().right, panelLeft: panel ? panel.getBoundingClientRect().left : Infinity, scrolls: element.scrollWidth > element.clientWidth + 1, scrollHint: element.className.includes("scroll-hint") };
  });
/** The ✦ column fits inside the card (and left of the panel) and the card does not scroll sideways. */
const starFits = (wrap, what) => async () => {
  const fit = await starColumn(wrap);
  must(fit.right <= fit.cardRight + 1 && fit.right <= fit.panelLeft + 1, `${what}: the ✦ column ends at ${fit.right}, card ${fit.cardRight}, panel ${fit.panelLeft}`);
  must(!fit.scrolls, `${what}: the catalogue card scrolls sideways`);
};

// Scene 115 (UI-21): the ✦ column of the catalogue stays whole with the AI panel open (1440, 115) and closed (115b), and at 1024 closed (115c); 1024 open (115d) is the panel overlay by design (D947); 390 (115e) scrolls with the fade hint.
async function ui21StarColumn({ page, combo, tag }) {
  // The file name carries the width the shot has, not the 1440 of the tag.
  const at = (width) => tag.replace(/\d+$/u, String(width));
  const table = await generate(page, combo);
  const wrap = page.locator(".grid-wrap", { has: table });
  await page.getByRole("button", { name: new RegExp(L.explain[combo.lang], "u") }).first().click();
  await page.getByText(L.badge[combo.lang]).first().waitFor();
  try {
    await wrap.first().scrollIntoViewIfNeeded();
    const open1440 = starFits(wrap.first(), `${tag} 1440 panel open`);
    await open1440();
    await shoot(page, combo, `115-ui21-star-column-open-${tag}`, { keepScroll: true, check: open1440 });
    await page.keyboard.press("Escape");
    await page.locator("aside.ai-interpret").waitFor({ state: "detached" });
    const closed1440 = starFits(wrap.first(), `${tag} 1440 panel closed`);
    await closed1440();
    await shoot(page, combo, `115b-ui21-star-column-closed-${tag}`, { keepScroll: true, badgeOptional: true, check: closed1440 });
    await page.setViewportSize({ width: 1024, height: HEIGHT });
    const closed1024 = starFits(wrap.first(), `${tag} 1024 panel closed`);
    await closed1024();
    await shoot(page, combo, `115c-ui21-star-column-1024-closed-${at(1024)}`, { width: 1024, keepScroll: true, badgeOptional: true, check: closed1024 });
    await page.getByRole("button", { name: new RegExp(L.explain[combo.lang], "u") }).first().click();
    await page.getByText(L.badge[combo.lang]).first().waitFor();
    must((await page.locator("aside.ai-interpret").count()) === 1, `${tag} the panel did not open at 1024`);
    await shoot(page, combo, `115d-ui21-star-column-1024-open-${at(1024)}`, { width: 1024, keepScroll: true });
    await page.keyboard.press("Escape");
    await page.setViewportSize({ width: 390, height: 844 });
    // The resize moves the page, so the card is revealed after it: its top comes on screen, then it is scrolled sideways to its end, where the ✦ column is.
    await revealTop(page, wrap.first());
    // At 390 px the sidebar is a sticky strip across the top: the card goes below it.
    await wrap.first().evaluate((element, margin) => {
      const strip = document.querySelector("aside.sidebar");
      const covered = strip ? strip.getBoundingClientRect().bottom + margin - element.getBoundingClientRect().top : 0;
      if (covered > 0) window.scrollBy(0, -covered);
      element.scrollLeft = element.scrollWidth;
    }, REVEAL_MARGIN);
    const starHeader = wrap.first().locator("thead th:last-child");
    const firstStar = wrap.first().locator("td:last-child > .btn").first();
    const narrow = async () => {
      must((await starColumn(wrap.first())).scrollHint, `${tag} 390: the catalogue card has no scroll hint`);
      await mustBeOnScreen(page, starHeader, `${tag} 390 ✦ column header`, wrap.first());
      await mustBeOnScreen(page, firstStar, `${tag} 390 first ✦ button`, wrap.first());
    };
    await narrow();
    log.push({ step: `${tag} ✦ column`, narrow: await starColumn(wrap.first()) });
    await shoot(page, combo, `115e-ui21-star-column-390-${at(390)}`, { width: 390, keepScroll: true, badgeOptional: true, check: narrow });
  } finally {
    await page.setViewportSize({ width: WIDTH, height: HEIGHT });
  }
}

await main();
