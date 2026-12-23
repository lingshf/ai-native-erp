// FAMA-89 (D1337): the managerial statement analysis page's Chinese text and its text function; the
// English text is managerial-statement-analysis-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import {
  type ManagerialStatementAnalysisKey,
  managerialStatementAnalysisEn,
} from "./managerial-statement-analysis-labels-en.ts";

export const managerialStatementAnalysisZh = {
  "msa.title": "管理用财务报表分析",
  "msa.description":
    "本页由上年与本年两期的管理用财务报表数字——营业收入、税后经营净利润、税后利息费用、净经营资产、净负债——计算股东权益、净利润与改进的杜邦分析体系的 8 个比率；再用连环替代法，按净经营资产净利率、税后利息率、净财务杠杆的顺序，把权益净利率的变动分解为三个因素的影响。",
  "msa.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "msa.privacy":
    "发送给 AI：发送上年与本年的营业收入、税后经营净利润、税后利息费用、净经营资产与净负债，以及本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "msa.teachingTitle": "教学提示",
  "msa.inputs": "输入",
  "msa.assume.units": "金额最多 2 位小数，不带符号；净负债须为正。",
  "msa.prior": "上年",
  "msa.current": "本年",
  "msa.priorRevenue": "上年营业收入",
  "msa.priorOperatingProfit": "上年税后经营净利润",
  "msa.priorInterest": "上年税后利息费用",
  "msa.priorNetOperatingAssets": "上年净经营资产",
  "msa.priorNetDebt": "上年净负债",
  "msa.currentRevenue": "本年营业收入",
  "msa.currentOperatingProfit": "本年税后经营净利润",
  "msa.currentInterest": "本年税后利息费用",
  "msa.currentNetOperatingAssets": "本年净经营资产",
  "msa.currentNetDebt": "本年净负债",
  "msa.sample": "载入教学样例 MA-41",
  "msa.explain": "解读管理用财务报表分析",
  "msa.pending": "正在解读。",
  "msa.outOfScope": "不在本页范围，先修改输入",
  "msa.fixField": "先修正“{field}”。",
  "msa.missingField": "还缺“{field}”，填完全部输入即显示结果。",
  "msa.stale": "输入已更改，请重新解读",
  "msa.issue.required": "请填写。",
  "msa.issue.invalid": "请输入数字，最多 2 位小数、20 个字符。",
  "msa.issue.range": "须在 {min} 到 {max} 之间。",
  "msa.rule.equity_not_positive": "有一年的净经营资产不大于净负债，股东权益不为正，先修改输入",
  "msa.rule.rate_over_hundred":
    "有一年的税后经营净利率或税后利息率高于 100%，超出本页范围，先修改输入",
  "msa.rule.times_over_hundred":
    "有一年的净经营资产周转次数或净财务杠杆高于 100，超出本页范围，先修改输入",
  "msa.results": "计算结果",
  "msa.summary": "管理用报表摘要",
  "msa.dupont": "改进的杜邦分析",
  "msa.substitution": "连环替代",
  "msa.item": "项目",
  "msa.step": "步骤",
  "msa.roe": "权益净利率（%）",
  "msa.effect": "影响（百分点）",
  "msa.row.netOperatingAssets": "净经营资产",
  "msa.row.netDebt": "减：净负债",
  "msa.row.equity": "股东权益",
  "msa.row.operatingProfit": "税后经营净利润",
  "msa.row.interest": "减：税后利息费用",
  "msa.row.netProfit": "净利润",
  "msa.ratio.operatingMargin": "税后经营净利率（%）",
  "msa.ratio.turnover": "净经营资产周转次数",
  "msa.ratio.returnOnNetOperatingAssets": "净经营资产净利率（%）",
  "msa.ratio.interestRate": "税后利息率（%）",
  "msa.ratio.spread": "经营差异率（%）",
  "msa.ratio.leverage": "净财务杠杆",
  "msa.ratio.leverageContribution": "杠杆贡献率（%）",
  "msa.ratio.returnOnEquity": "权益净利率（%）",
  "msa.swap.prior": "上年权益净利率",
  "msa.swap.operating": "替换净经营资产净利率",
  "msa.swap.interestRate": "替换税后利息率",
  "msa.swap.leverage": "替换净财务杠杆",
  "msa.swap.total": "合计：权益净利率变动",
  "msa.rounding": "各值由精确值分别舍入，表中各项相加或相乘可能与显示的合计或结果相差 0.01。",
  "msa.simplified": "教学简化：",
  "msa.simplified.prepared":
    "管理用财务报表已经编好：本页不做把资产负债表、利润表项目重分类为经营项目与金融项目这一步，也不分摊所得税；",
  "msa.simplified.yearEnd":
    "资产负债项目都用期末数（教材也有用平均数的写法），所以权益净利率 = 净利润 ÷ 期末股东权益；",
  "msa.simplified.identities":
    "股东权益 = 净经营资产 − 净负债，净利润 = 税后经营净利润 − 税后利息费用；净负债须为正（净金融资产不在本页范围），税后经营净利润不为负（经营亏损不在本页范围），净利润可以为负；",
  "msa.simplified.returnOnEquity":
    "权益净利率 = 净经营资产净利率 + (净经营资产净利率 − 税后利息率) × 净财务杠杆，与净利润 ÷ 股东权益精确相等；",
  "msa.simplified.order":
    "连环替代按净经营资产净利率 → 税后利息率 → 净财务杠杆的固定顺序，顺序不同，各因素的影响也不同；",
  "msa.simplified.rounding":
    "每个值由精确值各自舍入一次，表中各项相加或相乘可能与显示的合计或结果相差 0.01；",
  "msa.simplified.exact": "论断按精确值判定：经营差异率显示 0.00 时仍可能为正或为负。",
} as const satisfies Record<ManagerialStatementAnalysisKey, string>;

export type ManagerialStatementAnalysisText = PageText<ManagerialStatementAnalysisKey>;
export type { ManagerialStatementAnalysisKey };

/** The page's text function: its own keys, else the shared label. */
export const managerialStatementAnalysisPageText = (
  language: Language,
): ManagerialStatementAnalysisText =>
  pageText({ zh: managerialStatementAnalysisZh, en: managerialStatementAnalysisEn }, language);
