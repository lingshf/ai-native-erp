// A fake Playwright `chromium` for capture.selftest.mjs (D1036 ① gate 1, release docs, not product code).
// It answers from the shape of the locator chain, never from a DOM: it proves the scene flow, the helper calls and the
// assertions' wiring (counts, quoted figures, withheld identifiers), not that a selector matches the real page. That is
// the real-browser rehearsal's job (gate 2). Anything it does not know throws, so a new call in a scene fails loudly.
import { EventEmitter } from "node:events";
import { readFileSync, writeFileSync } from "node:fs";
import { captureText } from "./capture-source.mjs";

const seeded = JSON.parse(readFileSync(process.env.ERP_CAPTURE_FAKE_SEED, "utf8"));
const invoiceNo = seeded.invoices[0];
const COUNTS = { catalogue: 94, invoiceOpeners: seeded.invoices.length, lists: 3, other: 2 };

// One answer that carries every phrase the scenes look for, in both languages, and none of the withheld identifiers.
const COSTING_ANSWER = "实际制造费用 63500.00 元高于已分配数，少分配 2000.00 元一并借记销售成本，调整后销售成本 102000.00 元；完工 43680.00，在产品 10800.00，作业成本 100000.00；这次结转已冲销。 Actual overhead of 63500.00 is above the amount applied: the under-applied 2000.00 is debited to cost of goods sold as well, adjusted to 102000.00; completed 43680.00, work in process 10800.00, activity cost 100000.00; the posting has been reversed.";
const LEDGER_ANSWER = "本月借方合计 0.00，贷方合计 1.00，共 5 行。摘录只是前 3 行，不能据此推断本月其余各行。 Debits total 0.00 and credits 1.00 over 5 rows. The excerpt is just the first 3 rows; it says nothing about the other rows.";
const ANSWER = [
  "第 1 行未开票 10 第 2 行未开票 4 尚未开票 Line 1 has 10 line 2 has 4 not invoiced yet",
  `${COUNTS.other} 行分录 records ${COUNTS.other} lines 共 ${COUNTS.other} 笔收发 ${COUNTS.other} movements`,
  `共 ${COUNTS.other} 行 ${COUNTS.other} lines 共 ${COUNTS.other} 行： ${COUNTS.other} lines: 有效期至 ${seeded.validUntil} valid until ${seeded.validUntil}`,
  `共 ${COUNTS.invoiceOpeners} 张发票 ${COUNTS.invoiceOpeners} invoices under the current filter`,
  `共 ${COUNTS.lists} 张订单，按方向与币种 ${COUNTS.lists} orders under the current filter`,
  `共 ${COUNTS.lists} 张报价，按币种 (statuses are dated by it), ${COUNTS.lists} quotes by currency`,
  `这张采购发票价税合计 1,000.00 元，还欠 1,000.00；到期日 2026-02-14，尚未逾期。 This purchase invoice totals 1,000.00 gross with 1,000.00 still open; it is due on 2026-02-14 and not overdue yet.`,
  "期末账面价值 4110000.00 元。 The investment carrying amount ends at 4110000.00.",
  "合并净利润 4380000.00 元，归属母公司 4080000.00 元。 Consolidated net income 4380000.00, of which the parent holds 4080000.00.",
  "租赁负债 432947.67 元。 The lease liability is 432947.67.",
  "实际制造费用 63500.00 元高于按预定率分配的数，少分配 2000.00 元，全部转入销售成本，调整后销售成本 102000.00 元。 Actual overhead of 63500.00 is above the amount applied: 2000.00 is under-applied and closes to cost of goods sold, adjusted to 102000.00.",
  "80.00 303.26 620.92 924.18 4.18 2.10 42.00 2.00 24.18 55277.78 53111.11 53877.55 590000.00 110344.83 72000.00 83636.36 18000.00 56000.00 80000.00 24000.00 9600.00 0.9600 66666.67 8333.33 25000.00 12916.66 19.54 252500.00 38.00 50.00 1000000.00 9.9953 545000.00 312548.91 14451.09 70000.00 12000.00 58000.00 230000.00 19990.65 10009.35 87011.57 12988.43 91830.26 94818.69 96000.00 19200.00 40000.00 32000.00",
  // v0.40.0 scenes 59-63: the sentences of the demo answers (packages/infra/src/demo-ai-*.ts), in both languages.
  "加权平均股数 11500000.00，基本每股收益 1.00 元，稀释每股收益 0.88 元。 Basic EPS is 1.00 on 11500000.00 weighted average shares; diluted EPS is 0.88.",
  "第 2 季（-110000.00 元）季初借入 150000.00 元；第 3 季还本 110000.00 元、付息 2200.00 元；年末现金 111600.00 元。借款已全部还清。 Q2 (-110000.00) borrows 150000.00 at the start; Q3 110000.00 principal + 2200.00 interest; Year-end cash is 111600.00. Every loan is repaid by year end.",
  "最佳估计数 105000.00 元，账面金额 100000.00 元，第一年利息 5000.00 元，单独确认资产 30000.00 元。 The best estimate is 105000.00, carrying 100000.00, first year's interest 5000.00, an asset of 30000.00 is recognised separately.",
  "经济订货量 600 件，每年约订 6.00 次。合计 2520.00 元。交货期需求 50.00 件，再订货点 80 件。自定批量 400 件每年合计 2720.00 元，多花 200.00 元。 Order 600 units at a time, about 6.00 orders a year. Total 2520.00. The reorder point is 80. A custom order of 400 costs 2720.00 a year, 200.00 more.",
  "专门借款全年利息 120000.00 元，资本化 76250.00 元；一般借款资本化 48166.67 元；资本化合计 124416.67 元，费用化合计 331833.33 元。 Specific: capitalised 76250.00; general: capitalised 48166.67; Total capitalised 124416.67, expensed 331833.33.",
].join(" ");
// v0.40.0 scenes 64-65: the page and answer of FA-9's netOffset and of MA-19 without borrowing (contracts/inventory-write-down.ts, contracts/cash-budget.ts claims, demo-ai-inventory-write-down.ts, demo-ai-cash-budget.ts).
// v0.41.0 scenes 66-70 (infra demo-ai-high-low.ts, demo-ai-inventory-costing.ts, demo-ai-trade-config-words.ts): the answer of each page, both languages.
const MA21_ANSWER = "演示解读：高点为第 4 期，低点为第 3 期。单位变动成本 b = 2.1000 元。固定成本 a = 6300.00 元。预测业务量 6500 时，成本为 19950.00 元。 Demo interpretation: High point: period 4; low point: period 3. Variable cost per unit b = 2.1000. Fixed cost a = 6300.00. At a forecast activity of 6500 the cost is 19950.00. ";
const FA8_ANSWER = "演示解读：发出成本：先进先出 39350.00 元，月末一次加权平均 39795.92 元，移动加权平均 39500.69 元。 Demo interpretation: cost of goods sold: first in, first out 39350.00, monthly weighted average 39795.92, moving average 39500.69. ";
const TERMS_ANSWER = "演示解读：这是付款条件 N10W 虚构 N10W。贷项等其他单据不享。只有此前未核销过的发票在一次核销中结清全额时才可享折扣；先部分付款、之后再结清余额的，余额核销不享折扣。 Demo interpretation: These are payment terms N10W. credit notes and other documents never do. Only an invoice never settled before may take the discount: an invoice part-paid first and settled later gets no discount on the balance. ";
const OFFSET_ANSWER = "演示解读：合计成本 200000.00 元，合计可变现净值 190000.00 元。各项的计提与转回相互抵消，合计净额为 0，但仍需逐项作分录。 Demo interpretation: Total cost is 200000.00 and total net realizable value 190000.00. Item provisions and reversals offset, so the net total is 0, but each item still needs its entry. ";
// v0.42.0 scenes 71-75 (infra demo-ai-sales-mix.ts, demo-ai-government-grant.ts, demo-ai-deferred-tax.ts): the answer of each page, both languages.
// v0.44.0 scenes 76-89 (infra demo-ai-*.ts, web labels of the five new pages): the answer and the page text each scene looks for, both languages.
const IP_ANSWER = "演示解读：成本 8500000.00 元，期末公允价值 11200000.00 元，累计公允价值变动 2700000.00 元。 Demo interpretation: cost 8500000.00, closing fair value 11200000.00, cumulative fair value change 2700000.00.";
const DR_ANSWER = { zh: "演示解读：以资产清偿：应收账款余额 1,000,000.00，坏账准备 100,000.00，放弃债权的公允价值 860,000.00。债权人受让资产成本 870,000.00，债权账面价值 900,000.00。放弃债权的公允价值低于账面价值，差额 40,000.00 借记投资收益。债务人用于清偿的存货账面价值 700,000.00。债务账面价值与存货账面价值的差额 300,000.00 贷记其他收益—债务重组收益。", en: "Demo template, not a real analysis. Settled with inventory: receivable 1,000,000.00, allowance 100,000.00, fair value 860,000.00. Creditor's cost 870,000.00; carrying amount 900,000.00. The claim's fair value is below its carrying amount; the 40,000.00 difference is debited to investment income. The debtor's inventory is carried at 700,000.00. The 300,000.00 difference between the debt's carrying amount and the inventory's carrying amount is credited to other income (debt restructuring gains)." };
const AGI_ANSWER = "演示解读：可收回金额 4000000.00 元，资产组账面价值 5600000.00 元，减值损失 1600000.00 元。 Demo interpretation: recoverable amount 4000000.00, group carrying amount 5600000.00, impairment loss 1600000.00.";
const COC_ANSWER = "演示解读：CAPM 权益资本成本 10.20%，股利折现模型 11.00%。 Demo interpretation: CAPM cost of equity 10.20%, dividend discount 11.00%.";
const CP_ANSWER = "演示解读：单位变动成本率 60.00%，资金成本率 12.00%。现行方案税前损益 8776000.00 元，拟改方案 10440000.00 元，差额 1664000.00 元；变化最大的是边际贡献 2400000.00 元和现金折扣成本 300000.00 元，建议采用拟改方案。 Demo interpretation: variable cost 60.00%, capital cost 12.00%. Current pre-tax profit 8776000.00, proposed 10440000.00, difference 1664000.00; largest changes: contribution 2400000.00 and discount cost 300000.00; adopt the proposal.";
const OCB_ANSWER = "演示解读：现金需求 360000.00 元，转换成本 300.00 元，机会成本率 6.00%。最佳持有量 60000.00 元，总成本 3600.00 元；现行持有量 100000.00 元，总成本 4080.00 元，高于最佳。 Demo interpretation: requirement 360000.00, conversion cost 300.00, rate 6.00%. Optimal 60000.00 costs 3600.00; the current 100000.00 costs 4080.00, above the optimum.";
const CF_ANSWER = "演示解读：期初现金 50000.00 元，最低余额 -5000.00 元。 Demo interpretation: opening cash 50000.00, lowest balance -5000.00.";
const BANK_ANSWER = "演示解读：结束日总账余额 57777.34 元，未达账项 350.00 元，结束日后已匹配 600.00 元，差额 0.00 元。 Demo interpretation: ledger balance at the end date 57777.34, outstanding items 350.00, matched after the end date 600.00, difference 0.00.";
const CF_TEXT = {
  base: "最低余额：第 3 周 5,000.00。按当前假设，预测期内各周末预计余额都不低于零，最低为第 3 周的 5,000.00。 Lowest balance: week 3, 5,000.00. On the current assumptions no week ends below zero; the lowest is 5,000.00 in week 3.",
  gap: "按当前假设，第 1 周末预计余额为 −5,000.00，低于零；共有 1 周低于零。 最低余额：第 1 周 −5,000.00。 On the current assumptions the balance at the end of week 1 is forecast at −5,000.00, below zero; 1 week(s) in all are below zero. Lowest balance: week 1, −5,000.00.",
  exclude: "最低余额：第 3 周 0.00。按当前假设，预测期内各周末预计余额都不低于零，最低为第 3 周的 0.00。 Lowest balance: week 3, 0.00. On the current assumptions no week ends below zero; the lowest is 0.00 in week 3.",
};
const CF_TABLES = "未排期（贷项、预收预付） Unscheduled (credits, advances) 逾期未计入 Overdue, left out";
const RECON_TEXT = "结束日总账余额（B_end） 57,777.34 未达账项（T_out） 350.00 结束日后已匹配（T_ahead） 600.00 差额 0.00 差额为 0，且每行都有有效匹配：可以完成对账。 Ledger balance at the end date (B_end) 57,777.34 Outstanding items (T_out) 350.00 Matched after the end date (T_ahead) 600.00 Difference 0.00 结束日总账余额（B_end） 58,377.34 未达账项（T_out） 0.00 结束日后已匹配（T_ahead） 0.00 差额 0.00 Ledger balance at the end date (B_end) 58,377.34 Outstanding items (T_out) 0.00 Matched after the end date (T_ahead) 0.00 Difference 0.00";
const BANK_LINES = Array.from({ length: 12 }, (_, i) => `BR-${String(i + 1).padStart(2, "0")}`).join(" ");
const BANK_PREVIEW_OK = "共 9 行 9 lines 共 3 行 3 lines";
const BANK_REFUSAL = {
  balance: "无法导入，请改正以下问题： 期初加全部流水不等于期末。 This cannot be imported. Correct the following: The opening plus all lines does not equal the closing.",
  opening: "无法导入，请改正以下问题： 期初与上一张对账单的期末不一致 This cannot be imported. Correct the following: The opening differs from the previous statement's closing",
};
const MA22_ANSWER = "演示解读：组合单位边际贡献 W = 245.00 元，组合单位售价 S = 690.00 元，加权边际贡献率 35.51%。 Demo interpretation: Mix unit: W = 245.00, S = 690.00, weighted ratio 35.51%.";
const MA22_NEGATIVE_ANSWER = "演示解读：组合单位边际贡献为负，保本不可达。 Demo interpretation: Mix unit: W = -10.00, S = 690.00, break-even is not reachable.";
const FA26_ANSWER = "演示解读：第 1 年总额法折旧 120000.00 元，递延收益摊销 60000.00 元，净影响 60000.00 元；净额法折旧 60000.00 元。 Demo interpretation: Year 1: gross depreciation 120000.00, release 60000.00, net effect 60000.00; net-method depreciation 60000.00.";
const FA26_WIDE_ANSWER = "演示解读：第 1 年总额法折旧 19999999.99 元，递延收益摊销 20000000.00 元。 Demo interpretation: Year 1: gross depreciation 19999999.99, release 20000000.00.";
const FA11_ANSWER = "演示解读：应纳税所得额为 1000000.00 元，递延所得税 -2500.00 元，所得税费用 252500.00 元。所得税费用大于应交所得税：递延所得税负债本期减少 3500.00 元，递延所得税资产本期增加 1000.00 元，两项变动的净影响即上文的递延所得税。 Demo interpretation: deferred tax -2500.00, so income tax expense 252500.00. The expense is above the tax payable: the deferred tax liability fell by 3500.00 and the asset rose by 1000.00; their net effect is the deferred tax expense above.";
const GG_NOTES = [
  "两种方法合计相同；按分舍入，第 13 年起有 4 年相差，每年不超过 0.02 元。 Both methods have the same total; rounded to the cent, they differ in 4 years from year 13, by no more than 0.02 a year.",
  "按分舍入，总额法第 26 年起有 1 年摊销比折旧多 0.01 元，当年净影响为 −0.01 元。 Rounded to the cent, the gross method releases 0.01 more than it depreciates in 1 year from year 26, a net effect of −0.01.",
  "净额法按扣除补助后的 0.01 计提折旧。 The net method depreciates the 0.01 left after deducting the grant.",
];
const OLD_NOTHING = "本期无需调整。 so nothing is adjusted. ";
const WRITE_DOWN_PAGE = "甲 100,000.00 90,000.00 10,000.00 0.00 ▲ 计提 10,000.00 90,000.00 ▲ Provision 10,000.00 乙 100,000.00 100,000.00 0.00 10,000.00 ▼ 转回 10,000.00 100,000.00 ▼ Reversal 10,000.00 分录预览 Journal preview";
const WRITE_DOWN_TOTALS = "合计 · 本期调整 — 无需调整 Totals · This period's adjustment — No adjustment";
const NO_BORROW_ANSWER = "演示解读：全年无需借款。年末现金 415000.00 元。 Demo interpretation: Nothing needs to be borrowed this year. Year-end cash is 415000.00. \n\n会计原理：低于最低余额时，季初按借款单位的最小整数倍借款；高于时，季末先还最早的借款。\n\nAccounting principles: above the minimum, the earliest loans are repaid at the end. ";
const NO_BORROW_PAGE = "借款（季初） 0.00 期末现金 70,000.00 190,000.00 305,000.00 415,000.00 全年没有还款。 年末无未还借款。 Nothing is repaid this year. No loan is owed at year end.";
const withClaim = (text) => NO_BORROW_ANSWER.replace("\n\n", ` ${text}\n\n`);
const BORROW_SENTENCE = "第 2 季（-110000.00 元）季初借入 150000.00 元 Q2 (-110000.00) borrows 150000.00 at the start ";
// v0.39.0 scenes 52-54 and v0.40.0 scenes 64-65: the answer of each page, by the address the scene went to.
const EVENT_ANSWER = "演示解读：收付款事件，收款 1000.00 CNY。 Demo interpretation: a cash service event, a receipt of 1000.00 CNY.";
const RATE_ANSWER = "生效的 v1：100 JPY 折合 5.00000000 CNY；该行已被 v2 更正：100 JPY 折合 5.10000000 CNY。 Version 1: 100 JPY are worth 5.00000000 CNY; version 2 corrected this row: 100 JPY for 5.10000000 CNY.";
const ACCOUNT_ANSWER = "科目 1000 属于资产类，正常余额在借方。 Account 1000 is an asset account with a normal debit balance.";
// The row ✦ a scene opened: another row's ✦ is then blocked (aria-disabled), unless ERP_FAKE_WRONGROW models the bug.
const ROW_OPENER = /role\(button,(✦ (?:解读|Explain) \S+ v\d|(?:解读科目|Explain account) \d+|(?:解读|Explain) (?:DEPT|COST|N10W|N30))\)/u;
const DIMENSION_ANSWER = "演示解读：维度 DEPT 是一个有效的维度定义。 Demo interpretation: DEPT is an active dimension definition.";
// The numbers scenes 02-20 look for in the page text are taken from the capture script itself, so the fake page always carries them.
const scriptNumbers = [...captureText().matchAll(/-?\d+(?:,\d{3})*\\?\.\d+/gu)].map((match) => match[0].replace("\\", ""));
// Real Chrome at 1440 px since S73 4b (#1113): the FA-26 schedule fits its wrap in both languages (English headers wrap). ERP_FAKE_GGOVERFLOW forces overflow in both, ERP_FAKE_GGFIT forces a fit (a no-op default, kept for the negative tests).
const ggWrapOverflows = (page) => Boolean(process.env.ERP_FAKE_GGOVERFLOW) && !process.env.ERP_FAKE_GGFIT;

const FIGURES = `${scriptNumbers.map((n) => `${n} ${n}% \u2212${n}`).join(" ")} 19.54 % 59,000.00 43,680.00 5,320.00 26,000.00 23,000.00 10,800.00 100,000.00 30,000.00 20,000.00 50,000.00 42,000.00 40,500.00 102,000.00 252,500.00 182,500.00 少分配 Under-applied 2,000.00 38.00 50.00 ${seeded.stockAccount} 1,130.00 226.00 再订货点（件） 80 Reorder point (units) 80 8 个月 8 months 2241 6610 1,725.01 16,800.00 12,622.09 14,347.10 11,347.10 131.25 8.75 182.00 170.00 43.75 421,236.38 436,181.54 520,000.00 83,818.46 26,170.89 362,352.43 53,382.00 848,234.25 901,616.25 75.00 48.00 0.4815 22.44 6.45 6.65 20.00 8.70 9,000,000.00 8,000,000.00 1,000,000.00 2,000,000.00 36.73 15.00 21.00 22.00 23.00 12.65 14.00 16.00 130.00 280.00 1,402.59 1402.59 13.14 82,341.62 97.10 34.53 600,000.00 4,760,000.00 800,000.00 3,706,432.77 1,983,859.66 677,426.89 19.50 19.60 500,000.00 400,000.00 2,000,000.00 1,600,000.00 125,000.00 100,000.00 75,000.00 60,000.00 2,200,000.00 1,760,000.00 3,000.00 1,440.00 12,240.00 14,640.00 240.00 384,000.00 300,000.00 84,000.00 2,000.00 11,908.34 14,210.43 4,788.52 3,262.82 20,855.25 34,722,222.22 38,125,000.00 37,045,454.55 3,402,777.78 1,000,000.00 210,000.00 100,000.00 110,000.00`;

// v0.44.0 (S66): one text that carries every figure the accrual, schedule and period-close scenes read, in both languages (the fake answers from the locator, not from a DOM).
const S66_TEXT = "年度保险 / Annual insurance 12,000.00 2026-01-01 1,200.00 2241 6610 2026-01-31 2026-02-01 2026-12-31 2027-01-01 2026-04 2026-05-01 两期影响 Effect on two periods 已冲回 Reversed 待冲回 Awaiting reversal 冲回来源：本笔计提 Reversal source: this accrual 待冲回 1 笔 1 awaiting reversal 冲回日 2027-01-01，待该期间开放后生成 Reversal date 2027-01-01: generated once that period is open. 关闭 Closed 以下应计待冲回，生成冲回或作废后才能关闭： Reverse or void these pending accruals before closing:";

const TABLES_BY_PAGE = [
  [/#\/management\/activity-costing/u, ["作业分配率", "Activity rates", "两种方法的单位成本", "Unit cost by method"]],
  [/#\/fx-rates/u, ["汇率", "Rates"]],
];

const timeoutError = (message) => Object.assign(new Error(message), { name: "TimeoutError" });

const FA31_ANSWER = "演示解读：换出资产账面价值 600,000.00，公允价值 750,000.00，支付补价 50,000.00，相关税费 10,000.00。补价比例 6.25%，换入资产成本 = 810,000.00，差额 150,000.00 贷记资产处置损益。 Demo template: carrying amount given up 600,000.00, fair value 750,000.00, boot paid 50,000.00, fees 10,000.00. The ratio is 6.25%; cost = 810,000.00; the 150,000.00 difference is credited to asset disposal gains and losses.";
const FA32_ANSWER = "演示解读：资产与负债折算为 14,200,000.00 元与 5,680,000.00 元，净利润 1,057,500.00 元，期末未分配利润 1,402,500.00 元。本年外币报表折算差额 165,000.00，贷记其他综合收益。期末折算差额 317,500.00。 Demo template: translated assets 14,200,000.00, liabilities 5,680,000.00, net profit 1,057,500.00, closing retained earnings 1,402,500.00. This year's translation difference is 165,000.00, credited to other comprehensive income. The closing difference is 317,500.00.";
const FA33_ANSWER = "演示解读：划分为持有待售时减记 50,000.00，划分后账面价值 500,000.00。转回 25,000.00，期末账面价值 525,000.00。 Demo template: written down by 50,000.00 at classification; carrying amount after classification 500,000.00. 25,000.00 is reversed; closing carrying amount 525,000.00.";
const FLV_ANSWER = "演示解读：息税前利润 1,600,000.00，经营杠杆系数 1.88；方案甲每股收益 0.8125，方案乙每股收益 0.8250。无差别点息税前利润 1,500,000.00，每股收益 0.7500，预计息税前利润高于它，增加债务更优。 Demo template: EBIT 1,600,000.00, operating leverage 1.88; plan A EPS 0.8125, plan B EPS 0.8250. At the indifference EBIT of 1,500,000.00 the EPS is 0.7500; EBIT is above it, so debt is better.";
const FA34_ANSWER = "演示解读：已确认的预计负债 800,000.00，判决赔偿额 1,000,000.00。日后调整事项，净利润调减 150,000.00，未分配利润调减 135,000.00。 Demo template: provision 800,000.00, settlement 1,000,000.00. An adjusting event: net profit decreases by 150,000.00 and retained earnings by 135,000.00.";
const SEV_NO_TEXT = "资产负债表日不存在该状况，属于非调整事项，不调整报告年度报表，只在附注中披露。 Non-adjusting event 0.00 0.00 0.00 0.00 0.00";
const ERC_NO_TEXT = "该前期差错不重要，不追溯重述，直接计入本期损益。 The error is immaterial 500,000.00 125,000.00 375,000.00 0.00 0.00";
const FA34_NO_ANSWER = "演示解读：已确认的预计负债 800,000.00，判决赔偿额 1,000,000.00。资产负债表日不存在该状况，属于非调整事项。 Demo template: provision 800,000.00, settlement 1,000,000.00. This is a non-adjusting event.";
const FA35_NO_ANSWER = "演示解读：原已确认的费用 0.00，应确认的费用 500,000.00。该前期差错不重要，直接计入本期损益，净利润 375,000.00。 Demo template: recorded expense 0.00, correct expense 500,000.00. The prior-period error is immaterial, net profit 375,000.00.";
const FA35_ANSWER = "演示解读：原已确认的费用 0.00，应确认的费用 500,000.00。净利润调减 375,000.00，年初未分配利润调减 337,500.00。 Demo template: recorded expense 0.00, correct expense 500,000.00. Net profit decreases by 375,000.00, opening undistributed profit by 337,500.00.";
const MA28_ANSWER = "演示解读：本年净利润 2,000,000.00，下年投资所需资金 1,800,000.00，权益资金比例 60.00%。留存收益：剩余股利政策 1,080,000.00，固定股利支付率政策 1,200,000.00。 Demo template: net income 2,000,000.00, capital needed 1,800,000.00, equity share 60.00%. Retained earnings: 1,080,000.00 residual, 1,200,000.00 fixed payout.";
const FA36_ANSWER = "演示解读：累积影响数能切实可行地确定：是；税前利润差异：上年以前各年 700,000.00，上年 500,000.00，本年 200,000.00；所得税税率 25.00%，盈余公积提取比例 10.00%。采用追溯调整法，累积影响数 900,000.00，年初未分配利润调减 810,000.00，本年净利润 150,000.00。 Demo template: practicable: yes; differences 700,000.00, 500,000.00, 200,000.00; tax rate 25.00%, reserve rate 10.00%. Retrospective: cumulative effect 900,000.00, retained earnings 810,000.00, this year's net profit 150,000.00. Prospective: this year's difference 200,000.00, net profit 150,000.00.";
const APC_NO_TEXT = "累积影响数不能切实可行地确定，采用未来适用法。 Prospective 未计算 Not computed 50,000.00 150,000.00";
const STEP56_ANSWER = "演示解读：这是演示模式的模板。 Demo interpretation: a template.";
const MA30_ANSWER = "演示解读：债券价值 924.18 元，低于面值，按折价估值；价值高于市场价格 4.18 元，值得购买。本金现值 620.92。 Demo template: the bond is worth 924.18, a discount; 4.18 above the price, worth buying. Principal present value 620.92.";
const MA32_ANSWER = "演示解读：企业价值 14347.10 元，股权价值 11347.10 元，永续期价值 16800.00 元。 Demo template: enterprise value 14347.10, equity value 11347.10, terminal value 16800.00.";
const MA33_ANSWER = "演示解读：全部成本加成定价 182.00 元，变动成本加成定价 170.00 元，全部成本 140.00 元。 Demo template: full-cost price 182.00, variable-cost price 170.00, full cost 140.00.";
const MA34_ANSWER = "演示解读：净租赁优势 53382.00 元，税后租金现值 848234.25 元，购买的净成本现值 901616.25 元。 Demo template: net advantage of leasing 53382.00, after-tax rent 848234.25, net cost of buying 901616.25.";
const MA35_ANSWER = "演示解读：上行股价 75.00、下行股价 48.00，看涨期权价值 6.45，看跌期权价值 6.65。 Demo template: up price 75.00, down price 48.00, call 6.45, put 6.65.";
const MA36_ANSWER = "演示解读：权益净利率 20.00%，可持续增长率 8.70%。 Demo template: return on equity 20.00%, sustainable growth 8.70%.";
const FA39_ANSWER = "演示解读：合并成本 9000000.00，份额 8000000.00，少数股东权益 2000000.00，商誉 1000000.00。 Demo template: cost 9000000.00, share 8000000.00, non-controlling interest 2000000.00, goodwill 1000000.00.";
const FA40_ANSWER = "演示解读：市场 A 净额 21.00，市场 B 净额 22.00，选市场 B，公允价值 23.00。 Demo template: net of market A 21.00, market B 22.00, market B used, fair value 23.00.";
const FA41_ANSWER = "演示解读：当期损益 130.00，其他综合收益 50.00，期末净负债 280.00。 Demo template: profit or loss 130.00, other comprehensive income 50.00, closing net liability 280.00.";
const MA39_ANSWER = "演示解读：转换价值 1402.59，投资者报酬率 13.14%，税前股权成本 20.00%。 Demo template: conversion value 1402.59, investor return 13.14%, pre-tax cost of equity 20.00%.";
const MA40_ANSWER = "演示解读：净现值 82341.62 元。 Demo template: NPV 82341.62.";
const FA42_ANSWER = "演示解读：处置损益 600000.00 元，调整后账面价值 4760000.00 元，投资收益 800000.00 元。 Demo template: disposal gain 600000.00, adjusted carrying amount 4760000.00, investment income 800000.00.";
const FA43_ANSWER = "演示解读：租回价值 3706432.77 元，使用权资产 1983859.66 元，确认利得 677426.89 元。 Demo template: leaseback value 3706432.77, right-of-use asset 1983859.66, gain recognised 677426.89.";
const FA44_ANSWER = "演示解读：期望值 130000.00 元，计入金额 100000.00 元，交易价格 1100000.00 元。 Demo template: expected value 130000.00, included 100000.00, transaction price 1100000.00.";
const MA42_ANSWER = "演示解读：长期资金来源 7500000.00 元，闲置资金 500000.00 元，临时性负债 2500000.00 元。 Demo template: long-term sources 7500000.00, idle funds 500000.00, temporary debt 2500000.00.";
const FA45_ANSWER = "演示解读：分摊至商品 91324.20 元、积分 8675.80 元，本期积分收入 4109.59 元，合同负债 4566.21 元。 Demo template: goods 91324.20, points 8675.80, revenue this period 4109.59, contract liability 4566.21.";
const FA46_ANSWER = "演示解读：销售时退款负债 500000.00 元、收入 2000000.00 元，资产负债表日调减 125000.00 元，余下退款负债 75000.00 元，累计收入 2200000.00 元。 Demo template: refund liability 500000.00, revenue 2000000.00 at sale, 125000.00 adjustment, 75000.00 left, cumulative revenue 2200000.00.";
const FA47_ANSWER = "演示解读：资本化合计 384000.00 元，预期对价减估计成本 300000.00 元，减值 84000.00 元，每月摊销 2000.00 元。 Demo template: capitalised 384000.00, consideration less costs 300000.00, impairment 84000.00, 2000.00 amortised a month.";
const MA45_ANSWER = "演示解读：两项目净现值 11908.34 与 14210.43，共同年限净现值 20855.25。 Demo template: NPVs 11908.34 and 14210.43, common-life NPV 20855.25.";
const MA46_ANSWER = "演示解读：三个方案的股权价值 34722222.22、38125000.00、37045454.55。 Demo template: equity values 34722222.22, 38125000.00, 37045454.55.";
const FA48_ANSWER = "演示解读：交易价格 1000000.00 元，融资成分 210000.00 元，利息 100000.00 与 110000.00。 Demo template: transaction price 1000000.00, financing component 210000.00, interest 100000.00 and 110000.00.";
const MA44_ANSWER = "演示解读：自制批量 3000.00、总成本 12240.00，外购批量 300.00、总成本 14640.00，自制更省。 Demo template: making lot 3000.00, total 12240.00; buying lot 300.00, total 14640.00; making costs less.";
const MA43_ANSWER = "演示解读：平均需求 100.00，再订货点 110.00，总成本 54.00，保险储备 10.00。 Demo template: mean demand 100.00, reorder point 110.00, total cost 54.00, safety stock 10.00.";
const MA41_ANSWER = "演示解读：净资产收益率 19.60%，净财务杠杆贡献 2.10。 Demo template: ROE 19.60%, net financial leverage effect 2.10.";
const MA38_ANSWER = "演示解读：组合预期报酬率 14.00%，组合标准差 12.65%，加权平均标准差 16.00%。 Demo template: portfolio return 14.00%, portfolio deviation 12.65%, weighted average 16.00%.";
const MA37_ANSWER = "演示解读：放弃折扣成本 36.73%，短期借款实际利率 15.00%。 Demo template: cost of forgoing the discount 36.73%, effective loan rate 15.00%.";
const FA38_ANSWER = "演示解读：租赁投资净额 436181.54 元，未实现融资收益 83818.46 元，租赁收款额现值 421236.38 元。 Demo template: net investment 436181.54, unearned finance income 83818.46, present value 421236.38.";
const MA31_ANSWER = "演示解读：下一年股利 2.10 元，每股价值 42.00 元，高于市场价格 2.00 元，值得购买。 Demo template: next dividend 2.10, share value 42.00, 2.00 above the price, worth buying.";
const MA29_ANSWER = "演示解读：销售增加 2,000,000.00 元，追加资金需要量 800,000.00，留存收益增加 360,000.00，外部融资需求 340,000.00。 Demo template: the additional funding need is 800,000.00, retained earnings add 360,000.00, external financing is 340,000.00.";
const APC_HINT_LABEL = { zh: "上年以前各年税前利润差异", en: "Pre-tax difference of earlier years" };
const APC_HINTS = { zh: { missing: `还缺“${APC_HINT_LABEL.zh}”，填完全部输入即显示结果。`, fix: `先修正“${APC_HINT_LABEL.zh}”。` }, en: { missing: `“${APC_HINT_LABEL.en}” is missing; fill in every input to see the result.`, fix: `Fix “${APC_HINT_LABEL.en}” first.` } };
const SAMPLE_ROUTES = { "MA-34": "#/management/lease-or-buy?company=X", "MA-35": "#/management/option-valuation?company=X", "MA-36": "#/management/sustainable-growth?company=X", "FA-39": "#/business-combination?company=X", "FA-41": "#/defined-benefit-plan?company=X", "MA-39": "#/management/convertible-bond?company=X", "MA-40": "#/management/project-sensitivity?company=X", "FA-42": "#/equity-method-transition?company=X", "FA-43": "#/sale-leaseback?company=X", "MA-41": "#/management/managerial-statement-analysis?company=X", "FA-44": "#/variable-consideration?company=X", "MA-42": "#/management/working-capital-financing?company=X", "FA-45": "#/customer-loyalty-points?company=X", "MA-43": "#/management/safety-stock?company=X", "FA-46": "#/sales-with-right-of-return?company=X", "MA-44": "#/management/gradual-supply?company=X", "FA-47": "#/contract-costs?company=X", "MA-45": "#/management/unequal-life-projects?company=X", "MA-46": "#/management/capital-structure?company=X", "FA-48": "#/significant-financing?company=X", "FA-40": "#/fair-value-measurement?company=X", "MA-38": "#/management/portfolio-risk?company=X", "MA-37": "#/management/short-term-financing?company=X", "MA-29": "#/management/funding-need-forecast?company=X", "MA-30": "#/management/bond-valuation?company=X", "MA-31": "#/management/stock-valuation?company=X", "MA-32": "#/management/enterprise-valuation?company=X", "MA-33": "#/management/product-pricing?company=X", "FA-38": "#/lessor-lease?company=X", "FA-6": "#/bank-reconciliation?company=X", "FA-36": "#/accounting-policy-change?company=X", "MA-13": "#/management/investment-center?company=X", "MA-14": "#/management/transfer-pricing?company=X", "FA-34": "#/subsequent-events?company=X", "FA-35": "#/error-correction?company=X", "MA-28": "#/management/dividend-policy?company=X", "MA-7": "#/management/activity-costing?company=X", "MA-8": "#/management/process-costing?company=X", "MA-9": "#/management/special-order?company=X", "MA-10": "#/management/make-or-buy?company=X", "MA-11": "#/management/keep-or-drop?company=X", "MA-12": "#/management/product-mix?company=X", "MA-15": "#/management/job-costing?company=X", "MA-16": "#/management/variable-costing?company=X", "FA-31": "#/nonmonetary-exchange?company=X", "FA-32": "#/fx-statement-translation?company=X", "FA-33": "#/held-for-sale?company=X", "MA-27": "#/management/financial-leverage?company=X", "FA-14": "#/lease-liability?company=X", "FA-10": "#/profit-appropriation?company=X", "FA-7": "#/bad-debt-allowance?company=X", "FA-23": "#/earnings-per-share?company=X", "MA-19": "#/management/cash-budget?company=X", "FA-24": "#/provisions?company=X", "MA-20": "#/management/economic-order-quantity?company=X", "FA-25": "#/borrowing-costs?company=X", "MA-21": "#/management/high-low?company=X", "FA-8": "#/inventory-costing?company=X", "FA-11": "#/deferred-tax?company=X", "MA-22": "#/management/sales-mix?company=X", "FA-26": "#/government-grants?company=X", "FA-27": "#/investment-property?company=X", "FA-28": "#/asset-group-impairment?company=X", "FA-30": "#/debt-restructuring?company=X", "FA-20": "#/fixed-asset-depreciation?company=X", "FA-9": "#/inventory-write-down?company=X", "MA-23": "#/management/cost-of-capital?company=X", "MA-25": "#/management/credit-policy?company=X", "MA-26": "#/management/optimal-cash-balance?company=X", "FA-15": "#/debt-investment?company=X", "FA-16": "#/fvoci-debt?company=X", "FA-17": "#/fair-value-investment?company=X", "FA-18": "#/expected-credit-loss?company=X", "FA-19": "#/bond-payable?company=X", "FA-12": "#/equity-method?company=X", "FA-13": "#/consolidation-elimination?company=X" };
// UI-18 buttons that a blocked page keeps aria-disabled (step 1: FA-20, FA-8, FA-9; step 2: the seven finance pages).
const BLOCKED_BUTTON = "解读公允价值计量|Interpret the fair value measurement|解读投资组合的风险与报酬|Interpret portfolio risk and return|解读这项折旧|Explain this depreciation|让 AI 解读计价方法|Ask AI to interpret these methods|让 AI 解读存货跌价准备|Ask AI to interpret this write-down|解读这项债权投资|Explain this debt investment|解读这项其他债权投资|Explain this FVOCI debt investment|解读这两种处理|Explain both treatments|解读这项减值|Explain this impairment|解读这只可转债|Explain this convertible bond|解读这笔投资|Explain this investment|解读这张底稿|Explain this worksheet|解读这项租赁|Explain this lease|让 AI 解读这次利润分配|Ask AI to interpret this appropriation|解读这笔所得税|Explain this income tax|让 AI 解读坏账准备|Ask AI to interpret this allowance|解读财务杠杆与无差别点|Interpret the leverage and EPS indifference point|让 AI 解读这项决策|Ask AI to interpret this decision|让 AI 解读产品组合|Ask AI to interpret this product mix|让 AI 解读这组对照|让 AI 解读这张对照表|Ask AI to interpret this comparison|解读这组订单成本|Explain these job costs|解读两法利润差额|Explain the profit difference|解读日后调整事项|Interpret the event after the reporting period|解读前期差错更正|Interpret the prior-period error correction|解读会计政策变更|Interpret the accounting policy change|让 AI 解读这次业绩评价|Ask AI to explain this evaluation|让 AI 解读这次转移定价|Ask AI to explain this transfer|解读资金需要量预测|Interpret the funding need forecast|解读债券价值评估|Interpret the bond valuation|解读股票价值评估|Interpret the stock valuation|Interpret the enterprise valuation|Interpret the product pricing|Interpret the lessor lease|解读企业价值评估|解读产品定价|解读出租人租赁|解读租赁或购买决策|Interpret the lease-or-buy decision|解读期权价值评估|Interpret the option valuation|解读可持续增长率|Interpret the sustainable growth rate|解读企业合并|Interpret the business combination|解读短期筹资决策|Interpret the short-term financing choice|解读设定受益计划|Interpret the defined benefit plan|解读可转换债券筹资|Interpret the convertible bond financing|解读投资项目敏感分析|Interpret the project sensitivity analysis|解读成本法转为权益法|Interpret the change from cost to equity method|解读售后租回|Interpret the sale and leaseback|解读管理用财务报表分析|Interpret the managerial statement analysis|解读可变对价|Interpret the variable consideration|解读营运资本筹资策略|Interpret the working capital financing strategy|解读奖励积分|Interpret the loyalty points|解读保险储备|Interpret the safety stock|解读附退货条款的销售|Interpret the sale with right of return|解读陆续供应与自制外购|Interpret gradual supply and make-or-buy|解读合同成本|Interpret the contract costs|解读寿命期不同的互斥项目|Interpret unequal-life projects|解读资本结构决策|Interpret the capital structure decision|解读重大融资成分|Interpret the significant financing component|让 AI 解读这张调节表|Ask AI to interpret this reconciliation";
const BLOCKED_NOTE = "(?:bank-reconciliation|depreciation|inventory-costing|write-down|debt-investment|fvoci-debt|fair-value-investment|expected-credit-loss|bond-payable|equity-method|consolidation|lease-liability|appropriation|deferred-tax|bad-debt|special-order|make-or-buy|keep-or-drop|product-mix|activity-costing|process-costing|job-costing|variable-costing|investment|transfer)-blocked";
const BLOCKED_NOTE_LOC = `(?:#${BLOCKED_NOTE}|section\\.(?:sev|erc|apc|fnf|bv|sv|ev|pp|ll|lb|ov|sg|bcm|stf|fvm|ptf|dbp|cvb|pjs|emt|slb|msa|vc|wcf|clp|ss|swr|gs|ccs|ulp|csd|sfc)-results > p\\.(?:sev|erc|apc|fnf|bv|sv|ev|pp|ll|lb|ov|sg|bcm|stf|fvm|ptf|dbp|cvb|pjs|emt|slb|msa|vc|wcf|clp|ss|swr|gs|ccs|ulp|csd|sfc)-note:first-of-type)`;
const BLOCKED_ROUTES = "defined-benefit-plan|equity-method-transition|sale-leaseback|variable-consideration|customer-loyalty-points|sales-with-right-of-return|contract-costs|significant-financing|fair-value-measurement|business-combination|bank-reconciliation|fixed-asset-depreciation|inventory-costing|inventory-write-down|debt-investment|fvoci-debt|fair-value-investment|expected-credit-loss|bond-payable|equity-method|consolidation-elimination|lease-liability|profit-appropriation|deferred-tax|bad-debt-allowance|subsequent-events|error-correction|accounting-policy-change|lessor-lease|management/(?:enterprise-valuation|product-pricing|bond-valuation|stock-valuation|funding-need-forecast|investment-center|transfer-pricing|financial-leverage|special-order|make-or-buy|keep-or-drop|product-mix|activity-costing|process-costing|job-costing|variable-costing|lease-or-buy|option-valuation|sustainable-growth|short-term-financing|portfolio-risk|convertible-bond|project-sensitivity|managerial-statement-analysis|working-capital-financing|safety-stock|gradual-supply|unequal-life-projects|capital-structure)";
class Loc {
  constructor(page, desc) {
    this.page = page;
    this.desc = desc;
  }
  next(part) {
    return new Loc(this.page, `${this.desc}>${part}`);
  }
  locator(selector) {
    return this.next(`css(${selector})`);
  }
  getByRole(role, options = {}) {
    // Page-level tables are named by the page's own labels; a label of another page's table must fail like the real page would.
    const known = role === "table" && typeof options.name === "string" ? TABLES_BY_PAGE.find(([address]) => address.test(this.page.lastGoto ?? "")) : undefined;
    if (known && !known[1].includes(options.name)) throw new Error(`fake browser: no table named ${options.name} on ${this.page.lastGoto}`);
    return this.next(`role(${role},${options.name ?? ""})`);
  }
  getByLabel(label) {
    return this.next(`label(${label})`);
  }
  getByText(text) {
    return this.next(`text(${text})`);
  }
  filter(options = {}) {
    return this.next(`filter(${options.hasText ?? ""}${options.has ? "has" : ""})`);
  }
  first() {
    return this.next("first");
  }
  last() {
    return this.next("last");
  }
  nth(index) {
    return this.next(`nth(${index})`);
  }
  async waitFor() {}
  async isEnabled() {
    // ERP_FAKE_MORE_VANISHES: the notice's Load more is enabled when asked, then the page lists the company and the notice (with its button) is gone before the click.
    if (process.env.ERP_FAKE_MORE_VANISHES && /role\(button,(加载更多|Load more)/u.test(this.desc) && this.page.unlistedNow()) {
      this.page.pagesLeft = 0;
      this.page.moreGone = true;
    }
    return true;
  }
  async click(options = {}) {
    // Playwright waits for aria-disabled="true" buttons to become enabled unless the click is forced.
    if (!options.force && new RegExp(`role\\(button,/?(${BLOCKED_BUTTON}|解读债务重组|Interpret the debt restructuring)`, "u").test(this.desc) && (this.page.uiBlocked || this.page.drInvalid)) throw timeoutError("fake: the blocked button is aria-disabled; a plain click waits for it to be enabled");
    if (process.env.ERP_FAKE_CLICK_BROKEN && /role\(button,(加载更多|Load more)/u.test(this.desc) && this.page.unlistedNow()) throw new Error("fake: Target page, context or browser has been closed");
    if (this.page.moreGone && /role\(button,(加载更多|Load more)/u.test(this.desc)) throw timeoutError("fake: the Load more button is gone");
    if (/role\(link,(打开|Open) \S+\)$/u.test(this.desc) && this.page.blockedNow()) throw timeoutError("fake: the link is gone (catalogue unlisted or loading)");
    if (/css\(dialog\)/u.test(this.desc) && /role\(button,(确认匹配|Match)\)/u.test(this.desc) && (await this.isDisabled())) throw timeoutError("fake: [Match] is disabled until the cross-period tick is ticked");
    this.page.log.push(`click ${this.desc}`);
    if (/role\(button,(完成对账|Complete reconciliation)\)/u.test(this.desc) && /company=BK(?:ZH|EN)88\b/u.test(this.page.hash ?? "")) {
      const sinceGoto = this.page.log.slice(this.page.log.map((entry) => entry.startsWith("goto ")).lastIndexOf(true));
      if (!sinceGoto.some((entry) => /role\(button,(预览|Preview)\)/u.test(entry)) || sinceGoto.some((entry) => /role\(button,(批准过账|Approve posting)\)/u.test(entry))) throw new Error("fake: scene 88 must click Complete after an unapproved preview and before any approval");
    }
    if (/role\(button,(加载更多|Load more)/u.test(this.desc) && this.page.unlistedNow()) this.page.startLoad();
    if (/role\(button,[^)]*(解读这张发票|Interpret this invoice)/u.test(this.desc)) this.page.panelOpen = true;
    if (/role\(button,(确认冲销|Confirm reversal)/u.test(this.desc)) this.page.reversed = true;
    if (/section\[aria-label="(预览|Preview)"\]\)>role\(button,(确认|Confirm)\)/u.test(this.desc)) this.page.hash = `#/deferral-schedules/accruals/acc-new?company=${/company=(\w+)/u.exec(this.page.hash ?? "")?.[1] ?? "X"}`;
    // The app follows the open-next POST with a navigation to the opened month (close-commands.ts).
    if (/role\(button,(打开下一期间|Open next period)\)/u.test(this.desc)) this.page.hash = `#/period-close?company=${/company=(\w+)/u.exec(this.page.hash ?? "")?.[1] ?? "X"}&month=2027-01`;
    if (/role\(button,\/(问 AI|Ask AI)/u.test(this.desc)) this.page.askPanel = true;
    if (/role\(button,\/✦ (问 AI|Ask AI)\[：:\]\\s\*zzqx/u.test(this.desc)) {
      const typed = Object.entries(this.page.fills ?? {}).find(([key]) => /nav-search/u.test(key))?.[1];
      if (typed !== "zzqx") throw new Error("fake: Ask AI clicked before the sidebar search was typed");
      this.page.askPanel = true;
      this.page.askPrompt = typed;
    }
    if (/role\(button,\/?(解读对账单|Interpret the statement)/u.test(this.desc)) this.page.bankPanel = true;
    if (/role\(button,(生成演示解读|Run demo interpretation)/u.test(this.desc)) this.page.answered = true;
    const company = /company=(\w+)/u.exec(this.page.hash ?? "")?.[1] ?? "X";
    if (/role\(button,(确认导入|Confirm import)\)/u.test(this.desc)) {
      this.page.completed = false;
      this.page.hash = `#/bank-statements/stmt-${(this.page.imports = (this.page.imports ?? 0) + 1)}?company=${company}`;
    }
    if (/role\(link,(导入|Import)\)/u.test(this.desc)) this.page.hash = `#/bank-statements/import?company=${company}`;
    if (/role\(button,(确认匹配|Match)\)/u.test(this.desc)) this.page.matchedL5 = true;
    if (/role\(button,(完成对账|Complete reconciliation)\)/u.test(this.desc) && !/company=BK(?:ZH|EN)88\b/u.test(this.page.hash ?? "")) this.page.completed = true;
    if (/role\(button,(确认重新打开|Confirm reopening)\)/u.test(this.desc)) this.page.completed = false;
    const row = ROW_OPENER.exec(this.desc);
    if (row) this.page.openedRow = row[1];
    if (row && /N10W|N30/u.test(row[1])) this.page.panelOpen = true;
    const link = /role\(link,(?:打开|Open) (FA-23|FA-41|FA-42|FA-43|FA-44|FA-45|FA-46|FA-47|FA-48|MA-42|MA-43|MA-44|MA-45|MA-46|MA-39|MA-40|MA-41|FA-40|MA-38|MA-34|MA-35|MA-36|FA-39|MA-37|MA-29|MA-30|MA-31|MA-32|MA-33|FA-38|FA-6|MA-19|FA-24|MA-20|FA-25|MA-21|FA-8|FA-11|MA-22|FA-26|FA-27|FA-28|FA-30|FA-20|FA-9|MA-23|MA-25|MA-26|FA-15|FA-16|FA-17|FA-18|FA-19|FA-12|FA-13|FA-31|FA-32|FA-33|MA-27|FA-14|FA-10|FA-7|FA-34|FA-35|FA-36|MA-13|MA-14|MA-28|MA-7|MA-8|MA-9|MA-10|MA-11|MA-12|MA-15|MA-16)\)$/u.exec(this.desc);
    if (link) {
      this.page.hash = SAMPLE_ROUTES[link[1]];
      this.page.drInvalid = false;
      this.page.ia0 = false;
      this.page.apcNo = false;
      this.page.uiBlocked = false;
      this.page.drPanel = false;
      this.page.drEquity = false;
    }
    if (/role\(button,\/?(解读债务重组|Interpret the debt restructuring)/u.test(this.desc) && !this.page.drInvalid) this.page.drPanel = true;
  }
  async scrollIntoViewIfNeeded() {}
  async fill(value) {
    if (/hl-rows-0-activity/u.test(this.desc)) this.page.tied = value === "7000";
    if (/hl-forecast/u.test(this.desc)) this.page.forecastChanged = true;
    if (/sm-products-2-variableCost/u.test(this.desc)) this.page.smNegative = value === "86.00";
    if (/gg-cost/u.test(this.desc)) this.page.ggWide = value === "999999999.99";
    if (/#ip-life/u.test(this.desc)) this.page.ipInvalid = value === "2";
    if (/开发阶段满足资本化条件的支出|Development spending qualifying/u.test(this.desc)) this.page.ia0 = value === "0.00";
    if (/#dr-allowance/u.test(this.desc)) this.page.drInvalid = value === "1000000.01";
    if (/#depreciation-cost|#inventory-costing-openingQuantity|#write-down-1-cost|#debt-investment-faceValue|#fvoci-debt-faceValue|#fair-value-investment-purchasePrice|#expected-credit-loss-faceValue|#bond-payable-faceValue|#equity-method-cost|#consolidation-cost|#lease-liability-payment|#appropriation-netProfit|#bad-debt-existingAllowance|#sev-recognisedProvision|#apc-earlierDifference|#erc-recordedExpense|#flv-existingInterest|section\.bank-reconciliation-inputs input|-inputs"\] input >> nth=0/u.test(this.desc)) this.page.uiBlocked = value === "" || (/#apc-earlierDifference/u.test(this.desc) && value === "12abc");
    if (/#fnf-forecastSales/u.test(this.desc)) this.page.uiBlocked = value === "25000000.00";
    if (/#bv-faceValue/u.test(this.desc)) this.page.uiBlocked = value === "";
    if (/#sv-growthRate|#ev-growthRate/u.test(this.desc)) this.page.uiBlocked = value === "12";
    if (/#pp-directMaterials/u.test(this.desc)) this.page.uiBlocked = value === "";
    if (/#ll-periods/u.test(this.desc)) this.page.uiBlocked = value === "7";
    if (/#lb-leaseTerm/u.test(this.desc)) this.page.uiBlocked = value === "9";
    if (/#ov-riskFreeRate/u.test(this.desc)) this.page.uiBlocked = value === "30";
    if (/#sg-profitMargin|#bcm-consideration/u.test(this.desc)) this.page.uiBlocked = value === "";
    if (/#stf-creditDays/u.test(this.desc)) this.page.uiBlocked = value === "10";
    if (/#fvm-priceA/u.test(this.desc)) this.page.uiBlocked = value === "5";
    if (/#ptf-correlation|#dbp-currentServiceCost|#cvb-conversionRatio|#pjs-price|#emt-disposedPercent|#slb-annualRent|#msa-currentInterest|#vc-constraintAmount|#wcf-equity|#clp-contractPrice|#ss-ordersPerYear|#swr-unitsReturned|#gs-annualDemand|#ccs-incrementalCost|#ulp-investmentA|#csd-ebit|#sfc-consideration/u.test(this.desc)) this.page.uiBlocked = value === "";
    if (/#apc-earlierDifference/u.test(this.desc)) this.page.apcHint = value === "" ? "missing" : value === "12abc" ? "fix" : null;
    if (/#deferred-tax-accountingProfit/u.test(this.desc)) this.page.uiBlocked = value === "-5000000.00";
    (this.page.fills ??= {})[this.desc] = value;
    if (/cash-capitalSpending-1/u.test(this.desc)) this.page.lastGoto = "#/management/cash-budget?company=DEFAULT";
    if (/costing-sourceRef/u.test(this.desc)) this.page.batch = value;
  }
  async inputValue() {
    if (/ai-command-prompt/u.test(this.desc)) return this.page.askPrompt ?? "";
    return this.page.fills?.[this.desc] ?? "";
  }
  async focus() {}
  async selectOption(value) {
    if (/#sev-conditionExisted/u.test(this.desc)) this.page.sevNo = value === "no";
    if (/#erc-material/u.test(this.desc)) this.page.ercNo = value === "no";
    if (/#apc-practicable/u.test(this.desc)) this.page.apcNo = value === "no";
    (this.page.fills ??= {})[this.desc] = value;
  }
  async check() {
    if (/role\(radio,/u.test(this.desc) && /债务转为权益工具|Debt converted to equity/u.test(this.desc)) this.page.drEquity = true;
    if (/role\(radio,/u.test(this.desc)) {
      // Choosing an entry resets the tick; scene 87's April candidates (p-p2, rent-04) are past the match window, so it brings the tick and disables [Match] until ticked.
      this.page.crossChosen = /rent-04|p-p2/u.test(this.desc);
      for (const key of Object.keys(this.page.checked ?? {})) if (/role\(checkbox,/u.test(key)) delete this.page.checked[key];
    }
    (this.page.checked ??= {})[this.desc] = true;
  }
  async isChecked() {
    return Boolean(this.page.checked?.[this.desc]);
  }
  async isHidden() {
    return false;
  }
  async uncheck() {
    this.page.teachingOff = true;
  }
  async elementHandle() {
    return this;
  }
  async boundingBox() {
    if (process.env.ERP_FAKE_NODIFF && /job-costing-difference/u.test(this.desc)) return null;
    if (process.env.ERP_FAKE_POINTSOFF && this.page.forecastChanged && /hl-points-table/u.test(this.desc)) return { x: 300, y: -500, width: 1000, height: 400 };
    if (process.env.ERP_FAKE_FORECASTOFF && this.page.forecastChanged && /hl-forecast/u.test(this.desc)) return { x: 300, y: -500, width: 1000, height: 400 };
    if (process.env.ERP_FAKE_CLIPCELL && (!this.page.gridScrolled || process.env.ERP_FAKE_CLIPSTAY) && /nth\(25\)>css\(th,td\)>nth\(4\)(?:>first)?$/u.test(this.desc)) return { x: 1439, y: 120, width: 200, height: 30 };
    if (this.page.ggWide && this.page.answered && this.page.ggFocus) {
      const farBelow = { x: 281, y: 1805, width: 92, height: 44 };
      if (/gg-schedule[^>]*>css\(tbody tr\)>nth\(25\)/u.test(this.desc) && this.page.ggFocus === "answer") return farBelow;
      if (/ai-interpret-answer/u.test(this.desc) && (this.page.ggFocus === "row" || process.env.ERP_FAKE_ANSWERBELOW)) return farBelow;
    }
    if (process.env.ERP_FAKE_NOTESOFF && /gg-note/u.test(this.desc)) return { x: 300, y: -500, width: 1000, height: 400 };
    if (process.env.ERP_FAKE_LINESOFF && this.page.answered && /凭证行|Journal lines/u.test(this.desc)) return { x: 300, y: -500, width: 1000, height: 400 };
    if (process.env.ERP_FAKE_FIRSTGLOFF && this.page.answered && /(与总账核对：在产品|General ledger check: work in process)/u.test(this.desc)) return { x: 300, y: -500, width: 1000, height: 400 };
    if (process.env.ERP_FAKE_MA14LASTCLIP && /css\(thead th\)>last/u.test(this.desc)) return { x: 1439, y: 120, width: 200, height: 30 };
    if (process.env.ERP_FAKE_MA14CLIP && /css\(thead th\)>nth\(1\)/u.test(this.desc) && /ma14|MA-14|transfer|comparison|比较|对比/iu.test(this.desc)) return { x: 1439, y: 120, width: 200, height: 30 };
    // The app bar is two rows (96 px) up to 679 px, one row (48 px) above (D1279).
    if (/css\(\.appbar\)$/u.test(this.desc)) return { x: 0, y: 0, width: this.page.size.width, height: this.page.size.width <= 679 ? 96 : 48 };
    // A narrow window (scene 115e): the box shrinks to fit inside it.
    if (this.page.size && this.page.size.width < 1440) return { x: 8, y: 20, width: this.page.size.width - 16, height: Math.min(400, this.page.size.height - 60) };
    return { x: 300, y: 120, width: 1000, height: Math.min(400, this.page.size.height - 160) };
  }
  async isVisible() {
    if (process.env.ERP_FAKE_NODIFF && /job-costing-difference/u.test(this.desc)) return false;
    return true;
  }
  async isDisabled() {
    if (/css\(dialog\)/u.test(this.desc) && /role\(button,(确认匹配|Match)\)/u.test(this.desc)) return Boolean(this.page.crossChosen) && !Object.keys(this.page.checked ?? {}).some((key) => /role\(checkbox,/u.test(key));
    if (/role\(button,(确认导入|Confirm import)\)/u.test(this.desc)) return this.badImport() !== null;
    if (/role\(button,(确认结账|Confirm close)\)/u.test(this.desc)) return /company=ACB/u.test(this.page.hash ?? "");
    return /role\(button,(编辑|Edit) \d+\)/u.test(this.desc) && !process.env.ERP_FAKE_EDITENABLED;
  }
  // The refusal the typed statement would get: the closing or the opening of scene 84.
  badImport() {
    const fills = this.page.fills ?? {};
    const value = (field) => Object.entries(fills).find(([desc]) => desc.includes(`#bank-${field}`))?.[1];
    if (value("closing") === "58027.33") return "balance";
    if (value("opening") === "49999.99") return "opening";
    return null;
  }
  async getAttribute(name) {
    if (/role\(button,\/?(解读债务重组|Interpret the debt restructuring)/u.test(this.desc)) {
      if (name === "aria-disabled") return this.page.drInvalid ? "true" : null;
      if (name === "title") return this.page.drInvalid ? (/Interpret/u.test(this.desc) ? "Fix the inputs first" : "先修正输入") : null;
    }
    if (new RegExp(`role\\(button,/?(${BLOCKED_BUTTON})`, "u").test(this.desc) && this.page.uiBlocked) {
      if (name === "aria-disabled") return "true";
      if (name === "title") return /^#\/accounting-policy-change/u.test(this.page.hash ?? "") && this.page.apcHint ? APC_HINTS[this.page.prefs?.language === "en" ? "en" : "zh"][this.page.apcHint] : "BLOCKED-REASON";
    }
    if (/role\(button,\/?(解读投资性房地产|Interpret the investment property)/u.test(this.desc)) {
      if (name === "aria-disabled") return this.page.ipInvalid ? "true" : null;
      if (name === "title") return this.page.ipInvalid ? (/Interpret/u.test(this.desc) ? "Fix the inputs first" : "先修正输入") : null;
    }
    if (name === "aria-disabled" && /role\(button,\/?(解读高低点法|Interpret the high-low method)/u.test(this.desc)) return this.page.tied ? "true" : null;
    if (name === "title" && /role\(button,\/?(解读高低点法|Interpret the high-low method)/u.test(this.desc)) return this.page.tied ? (process.env.ERP_FAKE_NOTITLE ? null : /Interpret/u.test(this.desc) ? "Fix the inputs first" : "先修正输入") : null;
    if (name === "aria-disabled") {
      const row = ROW_OPENER.exec(this.desc);
      return row && this.page.openedRow && (this.page.panelOpen || !/N10W|N30/u.test(row[1])) && row[1] !== this.page.openedRow && !process.env.ERP_FAKE_WRONGROW ? "true" : null;
    }
    if (name === "title") {
      const row = ROW_OPENER.exec(this.desc);
      if (!(row && this.page.openedRow && (this.page.panelOpen || !/N10W|N30/u.test(row[1])) && row[1] !== this.page.openedRow && !process.env.ERP_FAKE_WRONGROW)) return null;
      return process.env.ERP_FAKE_NOTITLE ? null : /✦ Explain|\(Explain /u.test(this.desc) || /Explain/u.test(row[1]) ? "Collapse the open interpretation first" : "先收起当前解读";
    }
    if (name === "href") {
      if (/role\(link,(打开|Open)/u.test(this.desc)) {
        if (this.page.blockedNow()) return null;
        // ERP_FAKE_RELAPSE: right after the first ready read of the generic "Open" link the company list refetch drops the new company again (one more page to load).
        if (process.env.ERP_FAKE_RELAPSE && !this.page.relapsed && /link,(打开|Open)\)/u.test(this.desc)) {
          this.page.relapsed = true;
          this.page.pagesLeft = 1;
        }
      }
      // ERP_FAKE_RELAPSE_SAMPLE: the catalogue falls back right after the sample link's own href was read (before its click).
      if (process.env.ERP_FAKE_RELAPSE_SAMPLE && !this.page.relapsedSample && /link,(打开|Open) \S+\)/u.test(this.desc)) {
        this.page.relapsedSample = true;
        this.page.pagesLeft = 1;
      }
      return "#/x?company=DEFAULT";
    }
    return null;
  }
  async count() {
    const d = this.desc;
    if (/:not\(:has\(svg/u.test(d)) return 0;
    if (/nav\.nav/u.test(d) && /css\(a\)\$/u.test(d)) return 2;
    if (/svg\.brand-mark/u.test(d)) return 1;
    if (/gg-table/u.test(d) && /css\(thead th\)$/u.test(d)) return 6;
    // v0.44.0 (S66): the accrual and period-close pages. The close block of an accrual exists only for the close-block company; the accrual page offers no interpret button.
    if (/role\(alert,/u.test(d) && /#\/period-close/u.test(this.page.hash ?? "")) return /company=ACB/u.test(this.page.hash ?? "") ? 1 : 0;
    if (/role\(button,\/(AI 解读|AI interpret)/u.test(d) && /#\/deferral-schedules\/accruals/u.test(this.page.hash ?? "")) return 0;
    if (/css\(dialog\)/u.test(d) && /role\(checkbox,/u.test(d)) return this.page.crossChosen ? 1 : 0;
    const fieldRefusal = /css\(#bank-(closing|opening)-error\)/u.exec(d);
    if (fieldRefusal) return this.badImport() === (fieldRefusal[1] === "closing" ? "balance" : "opening") || (fieldRefusal[1] === "closing" && this.badImport() === "opening") ? 1 : 0;
    if (/ip-results-body|ip-schedule/u.test(d) && this.page.ipInvalid) return 0;
    if (/dr-results-body/u.test(d) && this.page.drInvalid) return 0;
    if (/aside\.ai-interpret|ai-interpret article\.ai-result/u.test(d) && (this.page.uiBlocked || this.page.drInvalid || this.page.ipInvalid || (this.page.tied && !process.env.ERP_FAKE_TIEOPEN))) return 0;
    if (/css\(aside\.ai-interpret\)$/u.test(d)) return 1;
    if (new RegExp(`css\\(${BLOCKED_NOTE_LOC}\\)$`, "u").test(d)) return this.page.uiBlocked ? 1 : 0;
    if (/css\(\.cf-below-text\)$/u.test(d)) return /company=FC27|cash-forecast/u.test(this.page.hash ?? "") && this.page.fills && Object.entries(this.page.fills).some(([k, v]) => /cf-arDelay/u.test(k) && v === "7") ? 1 : 0;
    const voided = /company=BK(?:ZH|EN)89V\b/u.test(this.page.hash ?? "");
    if (/role\(button,\/?(解读对账单|Interpret the statement)/u.test(d)) return voided ? 0 : COUNTS.other;
    if (/role\(button,(完成对账|Complete reconciliation)\)$/u.test(d)) return voided || this.page.completed ? 0 : 1;
    if (/role\(button,(重新打开|Reopen)\)$/u.test(d)) return !voided && this.page.completed ? 1 : 0;
    if (/(Textbook samples|教材样例)\)?>css\(tbody tr(?::has\(> th\[scope="row"\]\))?\)/u.test(d)) return COUNTS.catalogue;
    if (/css\(h4\.textbook-section-title\)$/u.test(d)) return 2;
    if (/css\(th\.textbook-chapter-title\)/u.test(d)) return 9;
    if (/text\(\/正在加载/u.test(d)) return 0;
    if (/>role\(link,(打开|Open)( \S+)?\)$/u.test(d) && this.page.blockedNow()) return 0;
    if (/>role\(link,(打开|Open) \S+\)$/u.test(d)) return 1;
    if (/text\(\/(不在已加载的页中|is not on the loaded pages)/u.test(d)) return this.page.unlistedNow() ? 1 : 0;
    if (/gg-table>css\(thead th\)$/u.test(d)) return 6;
    if (/gg-schedule[^>]*>css\(tbody tr\)$/u.test(d)) return this.page.ggWide ? (process.env.ERP_FAKE_FEWROWS ? 49 : 50) : 10;
    if (/css\(\.gg-results-body p\.gg-note\)$/u.test(d)) return 3;
    if (/css\(table\.hl-table\)$/u.test(d)) return this.page.tied ? 0 : 2;
    if (/aside\.teaching-tip/u.test(d)) return this.page.teachingOff ? 0 : COUNTS.other;
    if (/xpath=ancestor::td/u.test(d)) return 1;
    if (/role\(cell,/u.test(d)) return 1;
    if (/consolidation-journal"\] tbody\)$/u.test(d)) return process.env.ERP_FAKE_FIVEENTRIES ? 5 : 6;
    if (/costing-journals[^>]*>css\(dd a\)/u.test(d)) return this.page.reversed ? 2 : 1;
    if (/role\(table,(凭证行|Journal lines)\)>css\(tbody tr\)/u.test(d)) return 4;
    if (/debt-investment-schedule/u.test(d)) return 5;
    if (/fvoci-debt-schedule/u.test(d)) return 3;
    if (/expected-credit-loss-schedule/u.test(d)) return 4;
    if (/(fair-value-investment|bond-payable)-schedule/u.test(d)) return 2;
    if (/depreciation-detail/u.test(d)) return 6;
    if (/(转出科目核对|Transferred account check)[^>]*>css\(tbody tr\)/u.test(d)) return process.env.ERP_FAKE_TWOTRANSFERS ? 2 : 3;
    if (/ledger-detail>css\(tbody tr\)|css\(\.ledger-detail tbody tr\.journal-row\)/u.test(d)) return 5;
    if (/tinv-list-scroll\)>css\(tbody tr button\)/u.test(d)) return COUNTS.invoiceOpeners;
    if (/role\(table,(订单列表|Orders)\)|role\(table,(报价列表|Quotes)\)/u.test(d)) return COUNTS.lists;
    if (process.env.ERP_FAKE_NODIFF && /job-costing-difference/u.test(d)) return 0;
    return COUNTS.other;
  }
  async allInnerTexts() {
    if (/css\(\.gg-results-body p\.gg-note\)$/u.test(this.desc)) return GG_NOTES;
    if (/p\.sm-note/u.test(this.desc)) return [await this.innerText()];
    return [await this.innerText()];
  }
  async innerText() {
    const d = this.desc;
    // FA-30: the old h4 selector reads only the heading; the amounts live in the section's table cells.
    if (/css\(#dr-(creditor|debtor)\)/u.test(d)) return /creditor/u.test(d) ? "债权人 Creditor" : "债务人 Debtor";
    if (/section\.dr-side\[aria-labelledby="dr-creditor"\]/u.test(d)) return "债权人 Creditor 账面价值 900,000.00 成本 870,000.00 投资收益 -40,000.00";
    if (/section\.dr-side\[aria-labelledby="dr-debtor"\]/u.test(d)) return this.page.drEquity ? "债务人 Debtor 股份公允价值 860,000.00 股本 200,000.00 股本溢价 660,000.00 投资收益 140,000.00" : "债务人 Debtor 其他收益—债务重组收益 300,000.00";
    if (/css\(#bank-(closing|opening)-error\)/u.test(d)) return /closing/u.test(d) ? "期初加全部流水不等于期末。 The opening plus all lines does not equal the closing." : "期初与上一张对账单的期末不一致（第一张时须等于总账在开始日之前的余额）。 The opening differs from the previous statement's closing";
    if (/css\(h4\.textbook-section-title\)>nth\(0\)$/u.test(d)) return this.page.prefs?.language === "en" ? "Financial accounting (FA) · 48 samples" : "财务会计（FA） · 48 个样例";
    if (/css\(h4\.textbook-section-title\)>nth\(1\)$/u.test(d)) return this.page.prefs?.language === "en" ? "Management accounting (MA) · 46 samples" : "管理会计（MA） · 46 个样例";
    if (/label\[for="apc-earlierDifference"\]/u.test(d)) return APC_HINT_LABEL[this.page.prefs?.language === "en" ? "en" : "zh"];
    if (/apc-note:first-of-type/u.test(d) && this.page.apcHint) return APC_HINTS[this.page.prefs?.language === "en" ? "en" : "zh"][this.page.apcHint];
    if (new RegExp(`css\\(${BLOCKED_NOTE_LOC}\\)$`, "u").test(d)) return "BLOCKED-REASON";
    if (/css\(\.nav-results\)/u.test(d)) return "搜索结果（0） 没有匹配的页面。 Results (0) No matching pages.";
    if (/#\/(deferral-schedules\/|period-close)/u.test(this.page.hash ?? "") && !/ai-interpret-answer/u.test(d)) return S66_TEXT;
    if (process.env.ERP_FAKE_NOTABLEFIGURE && /eps-table|cash-table|prov-table|eoq-costs-table|bc-totals-table/u.test(d)) return "no figures";
    if (process.env.ERP_FAKE_NOLINEFIGURE && /role\(table,(凭证行|Journal lines)/u.test(d)) return "no figures";
    if (/role\(table,(凭证行|Journal lines)/u.test(d)) return FIGURES.replace("10,800.00 ", "");
    if (process.env.ERP_FAKE_NOGLFIGURE && /role\(region,\D{0,6}(与总账核对|General ledger check)/u.test(d)) return "no figures";
    if (/sm-mix-table/u.test(d) && this.page.smNegative) return `组合单位边际贡献 W −10.00 Mix unit contribution W −10.00${process.env.ERP_FAKE_NEWTARGET ? " 保本销售额 0.00" : ""}`;
    if (/sm-products-table/u.test(d) && this.page.smNegative) return "产品 C 单位边际贡献 −36.00 Product C unit contribution −36.00";
    if (/fnf-results-body/u.test(d) && Object.entries(this.page.fills ?? {}).some(([k, v]) => /fnf-forecastSales/u.test(k) && v === "9000000.00")) {
      const flat = Object.entries(this.page.fills ?? {}).some(([k, v]) => /fnf-netProfitMargin/u.test(k) && v === "0");
      return flat
        ? "销售收入减少 1,000,000.00 元。经营负债减少得更多，净经营资产反而增加。融资总需求 400,000.00 全部需外部融资。 Sales fall by 1,000,000.00. Spontaneous liabilities fall more, so net operating assets rise. The total financing need of 400,000.00 must all be raised externally. 0.00"
        : "销售收入减少 1,000,000.00 元。经营负债减少得更多，净经营资产反而增加。融资总需求 400,000.00，留存收益 270,000.00，外部融资 130,000.00。 Sales fall by 1,000,000.00. Spontaneous liabilities fall more, so net operating assets rise. Total need 400,000.00, retained earnings 270,000.00, external financing 130,000.00.";
    }
    if (/apc-results-body/u.test(d) && this.page.apcNo) return APC_NO_TEXT;
    if (/sev-results-body|sev-claim/u.test(d) && this.page.sevNo) return SEV_NO_TEXT;
    if (/erc-results-body|erc-claim/u.test(d) && this.page.ercNo) return ERC_NO_TEXT;
    if (/ai-interpret-answer/u.test(d) && !process.env.ERP_FAKE_BADFIGURE) {
      const hash = this.page.hash ?? "";
      if (/#\/debt-restructuring/u.test(hash)) return DR_ANSWER[this.page.prefs?.language === "en" ? "en" : "zh"];
      if (/#\/investment-property/u.test(hash)) return IP_ANSWER;
      if (/#\/asset-group-impairment/u.test(hash)) return AGI_ANSWER;
      if (/#\/management\/cost-of-capital/u.test(hash)) return COC_ANSWER;
      if (/#\/cash-forecast/u.test(hash)) return CF_ANSWER;
      if (/#\/management\/credit-policy/u.test(hash)) return CP_ANSWER;
      if (/#\/management\/optimal-cash-balance/u.test(hash)) return OCB_ANSWER;
      if (/#\/nonmonetary-exchange/u.test(hash)) return FA31_ANSWER;
      if (/#\/fx-statement-translation/u.test(hash)) return FA32_ANSWER;
      if (/#\/held-for-sale/u.test(hash)) return FA33_ANSWER;
      if (/#\/management\/financial-leverage/u.test(hash)) return FLV_ANSWER;
      if (/#\/accounting-policy-change/u.test(hash)) return FA36_ANSWER;
      if (/#\/subsequent-events/u.test(hash)) return this.page.sevNo ? FA34_NO_ANSWER : FA34_ANSWER;
      if (/#\/error-correction/u.test(hash)) return this.page.ercNo ? FA35_NO_ANSWER : FA35_ANSWER;
      if (/#\/management\/dividend-policy/u.test(hash)) return MA28_ANSWER;
      if (/#\/management\/funding-need-forecast/u.test(hash)) return MA29_ANSWER;
      if (/#\/management\/bond-valuation/u.test(hash)) return MA30_ANSWER;
      if (/#\/management\/stock-valuation/u.test(hash)) return MA31_ANSWER;
      if (/#\/management\/enterprise-valuation/u.test(hash)) return MA32_ANSWER;
      if (/#\/management\/product-pricing/u.test(hash)) return MA33_ANSWER;
      if (/#\/lessor-lease/u.test(hash)) return FA38_ANSWER;
      if (/#\/management\/lease-or-buy/u.test(hash)) return MA34_ANSWER;
      if (/#\/management\/option-valuation/u.test(hash)) return MA35_ANSWER;
      if (/#\/management\/sustainable-growth/u.test(hash)) return MA36_ANSWER;
      if (/#\/business-combination/u.test(hash)) return FA39_ANSWER;
      if (/#\/management\/short-term-financing/u.test(hash)) return MA37_ANSWER;
      if (/#\/fair-value-measurement/u.test(hash)) return FA40_ANSWER;
      if (/#\/management\/portfolio-risk/u.test(hash)) return MA38_ANSWER;
      if (/#\/defined-benefit-plan/u.test(hash)) return FA41_ANSWER;
      if (/#\/management\/convertible-bond/u.test(hash)) return MA39_ANSWER;
      if (/#\/management\/project-sensitivity/u.test(hash)) return MA40_ANSWER;
      if (/#\/equity-method-transition/u.test(hash)) return FA42_ANSWER;
      if (/#\/sale-leaseback/u.test(hash)) return FA43_ANSWER;
      if (/#\/management\/managerial-statement-analysis/u.test(hash)) return MA41_ANSWER;
      if (/#\/variable-consideration/u.test(hash)) return FA44_ANSWER;
      if (/#\/management\/working-capital-financing/u.test(hash)) return MA42_ANSWER;
      if (/#\/customer-loyalty-points/u.test(hash)) return FA45_ANSWER;
      if (/#\/management\/safety-stock/u.test(hash)) return MA43_ANSWER;
      if (/#\/sales-with-right-of-return/u.test(hash)) return FA46_ANSWER;
      if (/#\/management\/gradual-supply/u.test(hash)) return MA44_ANSWER;
      if (/#\/contract-costs/u.test(hash)) return FA47_ANSWER;
      if (/#\/management\/unequal-life-projects/u.test(hash)) return MA45_ANSWER;
      if (/#\/management\/capital-structure/u.test(hash)) return MA46_ANSWER;
      if (/#\/significant-financing/u.test(hash)) return FA48_ANSWER;
      if (/#\/bank-statements/u.test(hash)) return BANK_ANSWER;
    }
    if (/css\(\.cf-claims\)/u.test(d)) {
      const fills = Object.entries(this.page.fills ?? {});
      return fills.some(([k, v]) => /cf-arDelay/u.test(k) && v === "7") ? CF_TEXT.gap : fills.some(([k, v]) => /cf-overdue/u.test(k) && v === "exclude") ? CF_TEXT.exclude : CF_TEXT.base;
    }
    if (/css\(p\.cf-note\)/u.test(d)) return "资料截至 2026-02-28 Data as of 2026-02-28";
    if (/css\(table\.cf-table\)/u.test(d)) return `${FIGURES} ${CF_TABLES}`;
    if (/css\(section\.bank-preview\)/u.test(d)) {
      const bad = this.badImport();
      return bad ? BANK_REFUSAL[bad] : BANK_PREVIEW_OK;
    }
    if (/css\(table\.bank-lines\)$/u.test(d)) return `${FIGURES} ${BANK_LINES}`;
    if (/css\(dl\.bank-facts\)>filter\(/u.test(d)) return process.env.ERP_FAKE_BADRECON ? RECON_TEXT.replaceAll("差额 0.00", "差额 0.01").replaceAll("Difference 0.00", "Difference 0.01") : RECON_TEXT;
    if (/css\(table\.bank-lines tbody tr\)>filter\(BR-05\)/u.test(d)) return this.page.matchedL5 ? "BR-05 已匹配 Matched" : "BR-05 有歧义 Ambiguous";
    if (/css\(table\.bank-lines tbody tr\)>filter\(BR-/u.test(d)) return "已匹配 Matched";
    if (/h3#bank-draft/u.test(d)) return "BANK:fake:6:rev";
    const headCell = /gg-schedule[^>]*>css\(thead th\)>nth\((\d)\)$/u.exec(d);
    if (headCell) return (this.page.prefs?.language === "en" ? ["Year", "Gross-method depreciation", "Deferred income released", "Gross-method net effect", "Net-method depreciation", "Difference"] : ["年度", "总额法折旧", "递延收益摊销", "总额法净影响", "净额法折旧", "差额"])[Number(headCell[1])];
    const yearCell = /nth\(25\)>css\(th,td\)>nth\((\d)\)$/u.exec(d);
    if (yearCell) return [this.page.prefs?.language === "en" ? "Year 26" : "第 26 年", "19,999,999.99", "20,000,000.00", "−0.01", process.env.ERP_FAKE_NETDEP ? "5.00" : "0.00", "0.00"][Number(yearCell[1])];
    if (/p\.sm-note/u.test(d)) return process.env.ERP_FAKE_NOLOSSNOTE ? "" : "组合单位边际贡献为 −10.00，小于 0：卖得越多亏得越多。 the more is sold the bigger the loss";
    if (/gg-schedule[^>]*>css\(tbody tr\)>nth\(25\)$/u.test(d)) return "第 26 年 Year 26 19,999,999.99 20,000,000.00 −0.01 0.00 0.00";
    if (/css\(\.hl-tie\)$/u.test(d)) return "第 1、4 期业务量并列最高。高点与低点须各为唯一一期，不出结果。 Periods 1, 4 share the highest activity. The high and the low point must each be a single period, so there is no result.";
    if (/ai-interpret-answer/u.test(d) && !process.env.ERP_FAKE_BADFIGURE && /#\/management\/high-low/u.test(this.page.hash ?? "")) return MA21_ANSWER;
    if (/ai-interpret-answer/u.test(d) && !process.env.ERP_FAKE_BADFIGURE && /#\/management\/sales-mix/u.test(this.page.hash ?? "")) return this.page.smNegative ? MA22_NEGATIVE_ANSWER : MA22_ANSWER;
    if (/ai-interpret-answer/u.test(d) && !process.env.ERP_FAKE_BADFIGURE && /#\/government-grants/u.test(this.page.hash ?? "")) return this.page.ggWide ? FA26_WIDE_ANSWER : FA26_ANSWER;
    if (/ai-interpret-answer/u.test(d) && !process.env.ERP_FAKE_BADFIGURE && /#\/deferred-tax/u.test(this.page.hash ?? "")) return process.env.ERP_FAKE_OFFSETWORD ? FA11_ANSWER.replace("增加 1000.00 元", "增加 1000.00 元并相互抵消").replace("asset rose by 1000.00", "asset rose by 1000.00 and offsets it") : process.env.ERP_FAKE_ONEMOVE ? FA11_ANSWER.replace("递延所得税负债本期减少 3500.00 元，", "").replace("the deferred tax liability fell by 3500.00 and the asset", "the asset") : FA11_ANSWER;
    if (/ai-interpret-answer/u.test(d) && !process.env.ERP_FAKE_BADFIGURE && /#\/inventory-costing/u.test(this.page.hash ?? "")) return process.env.ERP_FAKE_LONGANSWER ? `${FA8_ANSWER}${" x".repeat(700)}` : FA8_ANSWER;
    if (/ai-interpret-answer/u.test(d) && !process.env.ERP_FAKE_BADFIGURE && /#\/trade\?/u.test(this.page.lastGoto ?? "")) return process.env.ERP_FAKE_PARTIALCLAIM ? `${TERMS_ANSWER} 发票部分核销时，本次核销部分也可享折扣。 the part settled may also take the discount. ` : TERMS_ANSWER;
    if (/ai-interpret-answer/u.test(d) && process.env.ERP_FAKE_BADFIGURE) return "少分配 102000.00 元 102000.00 is under-applied";
    if (/ai-interpret-answer/u.test(d) && /#\/events/u.test(this.page.lastGoto ?? "")) return process.env.ERP_FAKE_EVENTREF ? `${EVENT_ANSWER} ${seeded.eventRef}` : EVENT_ANSWER;
    if (/ai-interpret-answer/u.test(d) && /#\/fx-rates/u.test(this.page.lastGoto ?? "")) return RATE_ANSWER;
    if (/ai-interpret-answer/u.test(d) && /#\/accounts/u.test(this.page.lastGoto ?? "")) return ACCOUNT_ANSWER;
    if (/ai-interpret-answer/u.test(d) && /#\/dimensions/u.test(this.page.lastGoto ?? "")) return DIMENSION_ANSWER;
    if (/ai-interpret-answer/u.test(d) && /#\/inventory-write-down/u.test(this.page.lastGoto ?? "")) return process.env.ERP_FAKE_OLDNOTHING ? OFFSET_ANSWER + OLD_NOTHING : OFFSET_ANSWER;
    if (/ai-interpret-answer/u.test(d) && /#\/management\/cash-budget/u.test(this.page.lastGoto ?? "")) return process.env.ERP_FAKE_BORROWANSWER ? withClaim(BORROW_SENTENCE) : process.env.ERP_FAKE_ALLREPAID ? withClaim("借款已全部还清。 Every loan is repaid by year end.") : NO_BORROW_ANSWER;
    if (/css\(main\)$/u.test(d) && /#\/inventory-write-down/u.test(this.page.lastGoto ?? "")) return process.env.ERP_FAKE_JOURNALNONE ? `${WRITE_DOWN_PAGE} 本期无需调整，没有分录。 Nothing changes, so there is no entry.` : WRITE_DOWN_PAGE;
    if (/write-down-totals/u.test(d)) return WRITE_DOWN_TOTALS;
    if (/css\(main\)$/u.test(d) && /#\/management\/cash-budget/u.test(this.page.lastGoto ?? "")) return process.env.ERP_FAKE_ALLREPAIDPAGE ? `${NO_BORROW_PAGE} 年末借款已全部还清。 Every loan is repaid by year end.` : NO_BORROW_PAGE;
    if (process.env.ERP_FAKE_NODIFFERENCE && /variable-costing/u.test(d)) return "56,000.00 80,000.00";
    if (process.env.ERP_FAKE_WRONGGAP && /revenue-gap/u.test(d)) return "已收对价 90,000.00 − 累计确认收入 77,083.34 = 12,000.00";
    if (/ai-interpret-answer/u.test(d) && /#\/ledger/u.test(this.page.lastGoto ?? "")) return process.env.ERP_FAKE_LEDGERALL ? LEDGER_ANSWER.replace(/前 3 行/u, "前 5 行").replace(/first 3 rows/u, "first 5 rows") : LEDGER_ANSWER;
    if (/ai-interpret-answer/u.test(d) && /trade-(settlements|adjustments)/u.test(this.page.lastGoto ?? "")) return "演示解读：应收 1,130.00 元。 Demo reading: 1,130.00 receivable.";
    if (/ai-interpret-answer/u.test(d) && /costing-postings/u.test(this.page.lastGoto ?? "")) return process.env.ERP_FAKE_LEAK ? `${COSTING_ANSWER} ${seeded.orderId}` : COSTING_ANSWER;
    if (/ai-interpret-answer/u.test(d)) return process.env.ERP_FAKE_LEAK ? `${ANSWER} ${seeded.orderId}` : ANSWER;
    if (/costing-run/u.test(d)) return process.env.ERP_FAKE_NOBATCH ? "Posted" : `${this.page.batch} Posted`;
    if (/caption\)$/u.test(d)) return "结果摘要（先进先出法） Summary (FIFO) 结果摘要（作业成本法） Summary (activity-based costing)";
    if (/css\(div\.body\)$/u.test(d)) return process.env.ERP_FAKE_NOMODULE ? `分批法成本结转 ${this.page.batch}` : `分批法成本结转 ${this.page.batch} 来源模块: JOBCOST Source module: JOBCOST 来源模块: ABCCOST Source module: ABCCOST`;
    const cell = /nth\((\d)\)>css\(td\)>nth\(6\)$/u.exec(d);
    if (cell) return cell[1] === "0" ? "10" : "4";
    if (/未结项|Open item/u.test(d)) return process.env.ERP_FAKE_STATUSWRONG ? (d.includes("未结项") ? "✓\n已结清" : "✓\nSettled") : d.includes("未结项") ? "!\n未结" : "!\nOpen";
    if (/css\(h3\)(>first)?$/u.test(d)) return `Sales invoice · ${invoiceNo}`;
    return FIGURES;
  }
  async evaluate(fn) {
    const source = String(fn);
    // mustBeOnScreen answers "" for an uncovered element; the cell check answers true.
    if (source.includes("elementFromPoint")) return source.includes("bound.every") ? true : "";
    if (source.includes("scrollIntoView")) {
      // Post-send FA-26 layout (real Chrome, Gate 2): the answer sits below the 50-row table, so year 26 and the answer are never on screen together; the notes frame shows both.
      this.page.ggFocus = /nth\(25\)(?:>first)?$/u.test(this.desc) ? "row" : /ai-interpret-answer/u.test(this.desc) ? "answer" : "other";
      return undefined;
    }
    if (source.includes("activeElement")) return true;
    // mustBeOnScreen asks whether the element is a table (isTable in checks.mjs); the fake pages have none, and screen.selftest.mjs drives the table branch with its own stub.
    if (source.includes("table-probe")) return false;
    if (source.includes("clipPath")) return { name: "✦ 问 AI Ask AI", oneLine: true, hasSpan: true, hidden: false, spanRects: 1, spanInside: true, uncut: true, overflow: false };
    if (source.includes("textbook-section")) return [48, 46];
    if (source.includes("starColumnFit")) return { right: 900, cardRight: 1000, panelLeft: 1020, scrolls: Boolean(process.env.ERP_FAKE_STARSCROLL), scrollHint: true };
    if (source.includes("element.scrollWidth > element.clientWidth")) return /gg-results-body/u.test(this.desc) ? ggWrapOverflows(this.page) : !process.env.ERP_FAKE_NOWRAPOVERFLOW;
    if (source.includes("scrollTop =")) return undefined;
    if (source.includes("element.scrollHeight > element.clientHeight")) return true;
    if (source.includes("wrap.scrollWidth")) return true;
    if (source.includes("element.scrollTop")) return 100;
    if (source.includes("element.scrollLeft =")) {
      if (/gg-results-body/u.test(this.desc)) this.page.gridScrolled = true;
      return undefined;
    }
    throw new Error(`fake browser: unsupported locator.evaluate ${source.slice(0, 60)}`);
  }
  async evaluateAll(fn) {
    const evaluated = String(fn ?? "");
    if (evaluated.includes("icon.getBoundingClientRect")) return [20];
    if (evaluated.includes("input.getAttribute('inputmode')") || evaluated.includes('input.getAttribute("inputmode")')) return ["decimal", "text"];
    // The statement pages show the demo-AI badge only once their ✦ panel is open.
    if (/^#\/bank-statements/u.test(this.page.hash ?? "")) return Boolean(this.page.bankPanel) || Boolean(process.env.ERP_FAKE_BANKBADGE);
    // The collapsed, blocked ✦ of an invalid investment-property form carries no badge: it lives in the closed panel.
    if (/^#\/investment-property/u.test(this.page.hash ?? "") && this.page.ipInvalid) return false;
    // FA-30 and the blocked UI-18 asset pages: the badge lives in the ✦ panel, which stays closed until scene 99 opens it.
    if (this.page.ia0 || this.page.tied) return false;
    if (/^#\/debt-restructuring/u.test(this.page.hash ?? "")) return Boolean(this.page.drPanel);
    if (new RegExp(`^#/(${BLOCKED_ROUTES})`, "u").test(this.page.hash ?? "") && this.page.uiBlocked) return false;
    // The accrual and period-close pages have no ✦; only the app bar's Ask AI panel, once opened, carries the badge.
    if (/^#\/(deferral-schedules\/accruals|period-close)/u.test(this.page.hash ?? "")) return Boolean(this.page.askPanel);
    return true;
  }
}

class Page extends Loc {
  constructor(combo) {
    super(null, "page");
    this.page = this;
    this.combo = combo;
    this.log = [];
    this.size = { width: 1440, height: 900 };
    this.keyboard = {
      press: async (key) => {
        if (key === "Escape") this.panelOpen = false;
      },
    };
    this.events = new EventEmitter();
    // ERP_FAKE_PAGES="<pages>:<ms>": the generated company needs that many Load more clicks, each load takes <ms> with no notice, then the notice returns if pages remain.
    const [pages, ms] = (process.env.ERP_FAKE_PAGES ?? "0:0").split(":").map(Number);
    this.pagesLeft = pages;
    this.loadMs = ms;
    this.loadingUntil = 0;
  }
  blockedNow() {
    return this.pagesLeft > 0 || Date.now() < this.loadingUntil;
  }
  unlistedNow() {
    return this.pagesLeft > 0 && Date.now() >= this.loadingUntil;
  }
  startLoad() {
    this.pagesLeft -= 1;
    this.loadingUntil = Date.now() + this.loadMs;
  }
  on(...args) {
    return this.events.on(...args);
  }
  off(...args) {
    return this.events.off(...args);
  }
  listenerCount(name) {
    return this.events.listenerCount(name);
  }
  viewportSize() {
    return this.size;
  }
  async setViewportSize(size) {
    this.size = size;
  }
  setDefaultTimeout() {}
  url() {
    return "http://127.0.0.1:4391/#/costing-postings/run-1?company=DEFAULT";
  }
  async goto(url) {
    this.log.push(`goto ${url}`);
    this.lastGoto = url;
    this.askPanel = false;
    this.askPrompt = undefined;
    this.ia0 = false;
    this.hash = url.slice(url.indexOf("#"));
  }
  async waitForTimeout() {}
  async waitForURL() {}
  async waitForFunction() {}
  async screenshot(options = {}) {
    if (options.path) writeFileSync(options.path, `fake-png ${options.path} ${this.hash ?? ""} ${this.log.length}`);
  }
  async evaluate(fn) {
    const source = String(fn);
    if (source.includes("localStorage")) return { width: this.size.width, prefs: { ...this.prefs, ...(this.teachingOff ? { teaching: false } : {}) } };
    if (source.includes("document.activeElement?.getAttribute")) return process.env.ERP_FAKE_NOFOCUS ? "" : (this.openedRow ?? "");
    if (source.includes("scrollTo")) return undefined;
    if (source.includes("scrollY")) return 0;
    if (source.includes("location.hash")) return this.hash ?? "#/settlement";
    if (source.includes("link[rel~='icon']")) return { href: "/favicon.svg", ok: true, svg: true };
    if (source.includes("fetch(")) return "reversed";
    if (source.includes("scrollPaddingTop")) return 48;
    if (source.includes("scrollBy")) return undefined;
    if (source.includes("bound.every") && process.env.ERP_FAKE_CELLSOFF) return false;
    if (source.includes("elementFromPoint")) return source.includes("bound.every") ? true : "";
    if (source.includes("34.94")) return true;
    if (source.includes("documentElement.scrollWidth")) return [this.size.width, this.size.width];
    if (source.includes("getBoundingClientRect().top")) return 0;
    throw new Error(`fake browser: unsupported page.evaluate ${source.slice(0, 60)}`);
  }
}

// After Esc the ✦ panel is gone but the dialog stays: the Esc scene waits for the answer to detach.
const originalWaitFor = Loc.prototype.waitFor;
Loc.prototype.waitFor = async function waitFor(options = {}) {
  if (process.env.ERP_FAKE_NOSTALE && /depreciation-head\)>text\(|text\((输入已更改|Inputs changed)/u.test(this.desc)) throw new Error("fake browser: the result-changed hint is absent");
  if (process.env.ERP_FAKE_NOPRIVACY && /text\((打开面板不发送|Opening the panel)|fx-interpret-privacy/u.test(this.desc)) throw new Error("fake browser: the privacy line is absent");
  if (options.state === "detached" && this.page.panelOpen) throw new Error("fake browser: the panel is still open after Esc");
  return originalWaitFor.call(this, options);
};

export const chromium = {
  async launch() {
    return {
      async newContext() {
        let prefs = {};
        let page;
        return {
          async addInitScript(_script, value) {
            prefs = JSON.parse(value);
            if (page) page.prefs = prefs;
          },
          async newPage() {
            page = new Page();
            page.prefs = prefs;
            return page;
          },
          async close() {},
        };
      },
      async close() {},
    };
  },
};
