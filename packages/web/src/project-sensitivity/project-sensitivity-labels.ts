// FAMA-87 (D1332): the project sensitivity page's Chinese text and its text function; the English
// text is project-sensitivity-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import {
  type ProjectSensitivityKey,
  projectSensitivityEn,
} from "./project-sensitivity-labels-en.ts";

export const projectSensitivityZh = {
  "pjs.title": "投资项目敏感分析",
  "pjs.description":
    "由单价、销量、成本与税率推算投资项目的年税后营业现金流量与净现值，再用最大最小法求各变量使净现值为 0 的临界值，并求各变量单独 +10% 时的敏感系数；每个数字都可以手算复核。",
  "pjs.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "pjs.privacy":
    "发送给 AI：发送项目的投资、寿命、销量、价格与成本、税率与折现率，以及本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "pjs.teachingTitle": "教学提示",
  "pjs.inputs": "输入",
  "pjs.assume.scope":
    "本页只看一个投资项目：第 0 年一次投入，寿命期内每年的销量、单价与成本都相同。",
  "pjs.assume.units":
    "税率与折现率填百分数（“25%”填 25），寿命与年销量填整数，其余金额最多 2 位小数。",
  "pjs.investment": "初始投资",
  "pjs.life": "寿命（年）",
  "pjs.volume": "年销量",
  "pjs.price": "单价",
  "pjs.unitVariableCost": "单位变动成本",
  "pjs.fixedCost": "年固定付现成本",
  "pjs.taxRate": "所得税税率（%）",
  "pjs.discountRate": "折现率（%）",
  "pjs.sample": "载入教学样例 MA-40",
  "pjs.explain": "解读投资项目敏感分析",
  "pjs.pending": "正在解读。",
  "pjs.outOfScope": "不在本页范围，先修改输入",
  "pjs.fixField": "先修正“{field}”。",
  "pjs.missingField": "还缺“{field}”，填完全部输入即显示结果。",
  "pjs.stale": "输入已更改，请重新解读",
  "pjs.issue.required": "请填写。",
  "pjs.issue.invalid": "请输入数字，最多 2 位小数、20 个字符。",
  "pjs.issue.whole": "请输入整数，最多 20 个字符。",
  "pjs.issue.range": "须在 {min} 到 {max} 之间。",
  "pjs.rule.npv_not_positive": "净现值不为正，敏感分析没有意义，先修改输入",
  "pjs.rule.sensitivity_out_of_range":
    "有敏感系数的绝对值高于 10,000 或低于 0.1，超出本页范围，先修改输入",
  "pjs.results": "计算结果",
  "pjs.npv": "净现值",
  "pjs.item": "项目",
  "pjs.value": "值",
  "pjs.row.contributionMargin": "单位边际贡献",
  "pjs.row.depreciation": "年折旧额",
  "pjs.row.operatingCashFlow": "年税后营业现金流量",
  "pjs.row.annuityFactor": "年金现值系数",
  "pjs.row.presentValue": "营业现金流量现值",
  "pjs.row.investment": "减：初始投资",
  "pjs.row.netPresentValue": "净现值",
  "pjs.breakEven": "最大最小法",
  "pjs.sensitivity": "敏感系数（各变量单独 +10%）",
  "pjs.variable": "变量",
  "pjs.breakEvenValue": "临界值",
  "pjs.change": "变动率（%）",
  "pjs.npvAtTenPercent": "+10% 后净现值",
  "pjs.coefficient": "敏感系数",
  "pjs.var.price": "单价",
  "pjs.var.volume": "销量",
  "pjs.var.unitVariableCost": "单位变动成本",
  "pjs.var.fixedCost": "年固定付现成本",
  "pjs.var.investment": "初始投资",
  "pjs.simplified": "教学简化：",
  "pjs.simplified.investment":
    "初始投资在第 0 年一次投入，按寿命直线折旧，无残值；不考虑营运资本垫支与回收；",
  "pjs.simplified.level": "寿命期内每年销量、单价、成本都相同，营业现金流量在每年年末发生；",
  "pjs.simplified.cashFlow":
    "年税后营业现金流量 = (销量 × (单价 − 单位变动成本) − 年固定付现成本) × (1 − 税率) + 年折旧 × 税率；税前营业利润为负时视为可以抵减其他所得；",
  "pjs.simplified.oneAtATime":
    "每次只让一个变量变动，其余保持基准值；临界值是使净现值恰为 0 的该变量取值（销量可为小数）；",
  "pjs.simplified.coefficient":
    "敏感系数 = 净现值变动百分比 ÷ 变量变动百分比，变量单独 +10%；本页口径下净现值对每个变量都是线性的，所以临界值的变动率 = −1 ÷ 敏感系数；",
  "pjs.simplified.exact":
    "论断按精确值判定：敏感系数绝对值恰为 10 时，10% 的不利变动正好使净现值为 0，计入“不利 10% 即不为正”；",
  "pjs.simplified.left": "不做情景分析、概率分析与模拟，不考虑风险调整折现率。",
} as const satisfies Record<ProjectSensitivityKey, string>;

export type ProjectSensitivityText = PageText<ProjectSensitivityKey>;
export type { ProjectSensitivityKey };

/** The page's text function: its own keys, else the shared label. */
export const projectSensitivityPageText = (language: Language): ProjectSensitivityText =>
  pageText({ zh: projectSensitivityZh, en: projectSensitivityEn }, language);
