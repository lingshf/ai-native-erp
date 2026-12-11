// FAMA-26 (D1007): the investment-centre page's Chinese text and its text function; the English
// text is investment-center-labels-en.ts, beside it so each file stays within 250 lines.
import type { Language } from "../ui/labels.ts";
import { type PageText, pageText } from "./page-text.ts";
import { type InvestmentCenterKey, investmentCenterEn } from "./investment-center-labels-en.ts";

export const investmentCenterZh = {
  "center.title": "投资中心业绩评价：投资报酬率与剩余收益",
  "center.description": "投资报酬率看比率，剩余收益看金额；同一项目两种指标可能给出相反的决定。",
  "center.noJournal": "本页只计算，不读公司账簿，也不生成凭证。",
  "center.teachingTitle": "教学提示",
  "center.teaching":
    "投资报酬率 = 营业利润 ÷ 平均经营资产 = 销售利润率 × 资产周转率；剩余收益 = 营业利润 − 平均经营资产 × 要求的最低报酬率。",
  "center.inputs": "输入",
  "center.assumptions":
    "假设：营业利润与平均经营资产均取同一投资中心、同一期间；项目的投资额全部计入平均经营资产，项目利润全部计入营业利润；要求的最低报酬率由公司给定，对现有资产与新项目相同。",
  "center.block.centre": "本中心",
  "center.block.project": "拟投资项目（可空）",
  "center.field.sales": "销售收入",
  "center.field.operatingIncome": "营业利润（亏损为负）",
  "center.field.averageAssets": "平均经营资产",
  "center.field.requiredRate": "要求的最低报酬率（%）",
  "center.field.projectInvestment": "项目投资额",
  "center.field.projectIncome": "项目营业利润",
  "center.hint.sales": "本中心本期的销售收入",
  "center.hint.operatingIncome": "息税前，与销售收入同一期间",
  "center.hint.averageAssets": "期初与期末经营资产的平均数",
  "center.hint.requiredRate": "由公司给定，对新项目相同",
  "center.hint.projectInvestment": "全部计入平均经营资产；两项都空表示没有项目",
  "center.hint.projectIncome": "全部计入营业利润；可为负",
  "center.sample": "载入教学样例 MA-13",
  "center.issue.invalid_decimal": "请输入最多 2 位小数的数字。",
  "center.issue.invalid_percent": "请输入 0 到 100、最多 2 位小数的百分比。",
  "center.issue.too_large": "超出上限（不超过 1,000,000,000,000）。",
  "center.issue.too_large_percent": "不超过 100%。",
  "center.issue.too_small": "须大于 0。",
  "center.issue.too_small_signed": "低于下限（不低于 −1,000,000,000,000）。",
  "center.issue.too_small_percent": "不低于 0%。",
  "center.issue.project_incomplete": "项目的两项须同时填写或同时留空。",
  "center.incomplete": "填好本中心四项，结果随即显示。",
  "center.explain": "让 AI 解读这次业绩评价",
  "center.explainBlocked": "改正输入后才能让 AI 解读。",
  "center.results": "业绩评价",
  "center.table": "现状、项目、接受后与变化",
  "center.column.item": "指标",
  "center.column.current": "现状",
  "center.column.project": "项目",
  "center.column.after": "接受后",
  "center.column.change": "变化",
  "center.row.margin": "销售利润率",
  "center.row.turnover": "资产周转率",
  "center.row.operatingIncome": "营业利润",
  "center.row.averageAssets": "平均经营资产",
  "center.row.roi": "投资报酬率",
  "center.row.requiredReturn": "要求的报酬",
  "center.row.residualIncome": "剩余收益",
  "center.percent": "{value} %",
  "center.times": "{value} 次",
  "center.none": "不适用",
  "center.noProject": "未填项目：只显示本中心现状。",
  "center.accept": "接受",
  "center.reject": "拒绝",
  "center.byRoi": "按投资报酬率：",
  "center.byRoiBasis": "（接受后 {after} {sign} 现在 {now}）",
  "center.byRoiBasisTied": "（接受后与现在舍入后都是 {now}；按未舍入值，接受后略低于现在）",
  "center.byResidualIncome": "按剩余收益：",
  "center.byResidualIncomeBasis": "（项目剩余收益 {income} {sign} 0）",
  "center.byResidualIncomeBasisTied": "（项目剩余收益舍入后为 {income}；按未舍入值，它略低于 0）",
  "center.conflict": "目标不一致",
  "center.measuresDisagree": "两种指标结论不同",
  "center.conflictTied": "其中舍入后相同的报酬率按未舍入值比较。",
  "center.conflictGain":
    "两种指标给出相反的决定：项目报酬率 {project} 高于公司要求 {required}，对公司有利；但低于本中心现在的 {now}，按投资报酬率考核的经理会拒绝。",
  "center.conflictEven":
    "两种指标给出相反的决定：项目报酬率 {project} 刚好达到公司要求 {required}，按剩余收益规则接受；但低于本中心现在的 {now}，按投资报酬率考核的经理会拒绝。",
  "center.conflictReverse":
    "两种指标给出相反的决定：项目报酬率 {project} 低于公司要求 {required}，对公司不利；但不低于本中心现在的 {now}，按投资报酬率考核的经理会接受。",
  "center.principlesTitle": "会计原理",
  "center.principlesRoi":
    "投资报酬率 = 销售利润率 × 资产周转率，即 FA-5 杜邦分解的前两项，用在一个投资中心上。",
  "center.principlesRi":
    "剩余收益是本中心超过公司要求报酬的部分。凡报酬率高于要求的项目都会提高它，因此按剩余收益考核的经理与公司的选择一致。",
  "center.principlesLimit": "局限：它是金额，规模大的中心往往更大，不宜在不同规模的中心之间比较。",
} as const satisfies Record<InvestmentCenterKey, string>;

export type InvestmentCenterText = PageText<InvestmentCenterKey>;
export type { InvestmentCenterKey };

/** The page's text function: its own keys, else the shared label. */
export const investmentCenterText = (language: Language): InvestmentCenterText =>
  pageText({ zh: investmentCenterZh, en: investmentCenterEn }, language);
