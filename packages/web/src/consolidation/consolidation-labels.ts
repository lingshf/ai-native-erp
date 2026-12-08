// FAMA-31 (D1046): the consolidation worksheet page's Chinese text and its text function; the
// English text is consolidation-labels-en.ts, beside it so each file stays within 250 lines.
import type { Language } from "../ui/labels.ts";
import { type PageText, pageText } from "../management/page-text.ts";
import { type ConsolidationKey, consolidationEn } from "./consolidation-labels-en.ts";

export const consolidationZh = {
  "consolidation.title": "合并抵销（工作底稿）",
  "consolidation.description":
    "合并报表不是把两张报表简单相加：先在工作底稿上把母公司的成本法调整为权益法，再抵销母公司的投资与子公司的所有者权益、投资收益与子公司的利润分配，以及集团内部的购销。",
  "consolidation.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "consolidation.teachingTitle": "教学提示",
  "consolidation.teaching":
    "少数股东的数一律用“总额 − 母公司份额”求得，所以相加恒等。顺流交易的未实现利润全部由母公司承担。",
  "consolidation.inputs": "输入",
  "consolidation.assumptionsTitle": "假设：",
  "consolidation.assumption.control":
    "母公司于本年年初以现金取得子公司控制权（非同一控制下企业合并），持股 50.01 %–100.00 %；本页不判断是否构成控制。",
  "consolidation.assumption.fairValue":
    "购买日子公司可辨认资产、负债的公允价值等于账面价值；少数股东权益按可辨认净资产的份额计量。",
  "consolidation.assumption.costMethod":
    "母公司个别报表对子公司用成本法，宣告的现金股利计入投资收益。",
  "consolidation.assumption.intraGroup":
    "只有一笔顺流内部存货交易（母公司卖给子公司），期末子公司仍持有一部分；不考虑以前年度的未实现利润与所得税影响。",
  "consolidation.assumption.equity":
    "子公司所有者权益在底稿上作一行（实收资本、资本公积、盈余公积与未分配利润的合计）。",
  "consolidation.block.acquisition": "取得",
  "consolidation.block.year": "子公司本年",
  "consolidation.block.group": "集团内部",
  "consolidation.field.cost": "母公司长期股权投资成本（合并成本）",
  "consolidation.field.ownershipPercent": "持股比例（%）",
  "consolidation.field.subsidiaryOpeningEquity": "购买日子公司所有者权益（= 可辨认净资产公允价值）",
  "consolidation.field.subsidiaryNetIncome": "子公司本年净利润（亏损为负）",
  "consolidation.field.subsidiaryDividends": "子公司本年宣告的现金股利",
  "consolidation.field.parentOwnIncome": "母公司自身净利润（不含来自子公司的投资收益，亏损为负）",
  "consolidation.field.intraSales": "母公司对子公司的内部销售收入",
  "consolidation.field.intraCost": "这批货母公司的销售成本",
  "consolidation.field.unsoldPercent": "期末子公司仍持有的比例（%）",
  "consolidation.sample": "填入教学样例 FA-13",
  "consolidation.issue.invalid_decimal": "请输入数字，最多 2 位小数。",
  "consolidation.issue.too_small": "不能小于 {min}。",
  "consolidation.issue.too_large": "不能超过 {max}。",
  "consolidation.rule.bargain_purchase":
    "合并成本低于应享有的净资产份额：负商誉不在本页范围（见 FA-12）。",
  "consolidation.rule.intra_sale_at_loss": "内部销售收入低于成本：内部亏本销售不在本页范围。",
  "consolidation.rule.negative_subsidiary_equity":
    "子公司期末所有者权益（购买日权益 + 净利润 − 现金股利）小于零。",
  "consolidation.rulesTitle": "这组输入不在本页范围：",
  "consolidation.incomplete": "填完全部输入即显示结果。",
  "consolidation.explain": "解读这张底稿",
  "consolidation.explainBlocked": "AI 只解读完整的结果。",
  "consolidation.explainOutOfRange": "这组输入没有结果可解读。",
  "consolidation.results": "结果",
  "consolidation.initial": "初始计量",
  "consolidation.share": "母公司应享有子公司净资产份额（S）",
  "consolidation.goodwill": "商誉（成本 − S）",
  "consolidation.nciAtAcquisition": "购买日少数股东权益",
  "consolidation.methodsTable": "成本法调整为权益法",
  "consolidation.column.item": "项目",
  "consolidation.column.costMethod": "成本法（母公司个别报表）",
  "consolidation.column.equityMethod": "权益法（工作底稿）",
  "consolidation.method.income": "投资收益",
  "consolidation.method.investment": "长期股权投资",
  "consolidation.methodsNote":
    "权益法：确认净利润份额 {income}，减去成本法下已作为投资收益的股利份额 {dividend}。",
  "consolidation.equity": "子公司权益与少数股东权益",
  "consolidation.subsidiaryEndingEquity": "子公司期末所有者权益",
  "consolidation.nciEnding": "期末少数股东权益",
  "consolidation.nciIncome": "少数股东损益",
  "consolidation.unrealizedProfit": "子公司期末存货中的未实现内部利润",
  "consolidation.income": "合并净利润与归属拆分",
  "consolidation.consolidatedNetIncome": "合并净利润",
  "consolidation.attributableToParent": "归属于母公司所有者的净利润",
  "consolidation.attributableToNci": "少数股东损益",
  "consolidation.journal": "调整与抵销分录",
  "consolidation.journalTable": "工作底稿分录（不记账）",
  "consolidation.column.account": "科目",
  "consolidation.column.debit": "借方",
  "consolidation.column.credit": "贷方",
  "consolidation.side.debit": "借",
  "consolidation.side.credit": "贷",
  "consolidation.total": "合计",
  "consolidation.step.equityAdjustment": "1. 确认净利润份额",
  "consolidation.step.dividendAdjustment": "2. 冲回股利份额",
  "consolidation.step.investmentElimination": "3. 投资与权益抵销",
  "consolidation.step.incomeElimination": "4. 投资收益与利润分配抵销",
  "consolidation.step.intraSales": "5. 内部销售抵销",
  "consolidation.step.unrealizedProfit": "6. 未实现利润抵销",
  "consolidation.why.equityAdjustment":
    "把成本法调整为权益法：确认母公司应享有的子公司净利润份额。",
  "consolidation.why.dividendAdjustment": "冲回成本法下计入投资收益的股利：权益法下股利冲减投资。",
  "consolidation.why.investmentElimination":
    "抵销母公司的投资与子公司的所有者权益，差额是商誉与少数股东权益。",
  "consolidation.why.incomeElimination":
    "抵销投资收益与少数股东损益，对应子公司的利润分配与本年未分配利润。",
  "consolidation.why.intraSales": "抵销内部销售：对集团只是商品换了地方。",
  "consolidation.why.unrealizedProfit": "抵销子公司仍持有的存货中包含的内部利润。",
  "consolidation.account.investment": "长期股权投资",
  "consolidation.account.investmentIncome": "投资收益",
  "consolidation.account.subsidiaryEquity": "子公司所有者权益",
  "consolidation.account.goodwill": "商誉",
  "consolidation.account.nci": "少数股东权益",
  "consolidation.account.nciIncome": "少数股东损益",
  "consolidation.account.distributions": "对所有者的分配",
  "consolidation.account.retainedEarnings": "未分配利润—本年",
  "consolidation.account.revenue": "营业收入",
  "consolidation.account.costOfSales": "营业成本",
  "consolidation.account.inventory": "存货",
  "consolidation.previewOnly": "仅预览，不记账；金额为零的行与分录不列出，负数移到另一方。",
  "consolidation.principlesTitle": "会计原理",
  "consolidation.principlesControl": "母公司控制子公司，就要把它纳入合并范围。",
  "consolidation.principlesEquity":
    "母公司个别报表用成本法；底稿先调为权益法（与 FA-12 相同），投资才能与子公司权益对上并抵销。",
  "consolidation.principlesNci":
    "少数股东权益是子公司净资产中不属于母公司的部分，少数股东损益是其净利润中的相应部分，都由总额减母公司份额得到。",
  "consolidation.principlesUnrealized":
    "顺流交易的未实现利润在商品售出集团之前不能确认，全部由母公司承担。",
  "consolidation.principlesScope": "多法人账簿上的合并不在本页。",
} as const satisfies Record<ConsolidationKey, string>;

export type ConsolidationText = PageText<ConsolidationKey>;
export type { ConsolidationKey };

/** The page's text function: its own keys, else the shared label. */
export const consolidationText = (language: Language): ConsolidationText =>
  pageText({ zh: consolidationZh, en: consolidationEn }, language);
