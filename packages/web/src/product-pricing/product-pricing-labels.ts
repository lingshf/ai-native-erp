// FAMA-76 (D1310): the product-pricing page's Chinese text and its text function; the English
// text is product-pricing-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { type ProductPricingKey, productPricingEn } from "./product-pricing-labels-en.ts";

export const productPricingZh = {
  "pp.title": "产品定价",
  "pp.results": "计算结果",
  "pp.description":
    "为一种产品计算完全成本加成、变动成本加成与目标成本三种定价参考；每个数字都可以手算复核。",
  "pp.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "pp.privacy":
    "发送给 AI：发送单位直接材料、直接人工、变动制造费用、固定制造费用总额、产量、两种成本加成率、目标价格与目标利润率，以及本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "pp.teachingTitle": "教学提示",
  "pp.teachingSummary":
    "成本加成法从成本出发加上利润定价；目标成本法从市场价格出发减去目标利润，倒推出允许的成本。",
  "pp.inputs": "输入",
  "pp.assume.scope":
    "本页为一种产品计算三种定价参考：完全成本加成、变动成本加成与目标成本。只用单位制造成本；销售和管理费用不计入单位成本，由完全成本加成率弥补。",
  "pp.assume.cost":
    "单位变动成本 VMC = 单位直接材料 + 单位直接人工 + 单位变动制造费用；单位固定制造费用 = 固定制造费用总额 ÷ 产量；单位制造成本 UMC = VMC + 单位固定制造费用（完全成本法）。",
  "pp.assume.markup":
    "完全成本加成价格 P1 = UMC × (1 + 完全成本加成率)；变动成本加成价格 P2 = VMC × (1 + 变动成本加成率)。",
  "pp.assume.target":
    "目标成本 TC = 目标价格 − 单位目标利润，单位目标利润 = 目标价格 × 目标利润率（按售价计）；成本差距 = UMC − TC，为正时表示要降低的成本。",
  "pp.assume.excluded": "本页不判断哪种定价“正确”，也不给出售价建议。",
  "pp.group.unitCost": "单位成本",
  "pp.group.costPlus": "成本加成",
  "pp.group.targetCosting": "目标成本",
  "pp.directMaterials": "单位直接材料",
  "pp.directLabour": "单位直接人工",
  "pp.variableOverhead": "单位变动制造费用",
  "pp.fixedOverhead": "固定制造费用总额",
  "pp.quantity": "产量（件）",
  "pp.fullCostMarkup": "完全成本加成率（%）",
  "pp.variableCostMarkup": "变动成本加成率（%）",
  "pp.targetPrice": "目标价格",
  "pp.targetMargin": "目标利润率（%）",
  "pp.sample": "载入教学样例 MA-33",
  "pp.explain": "解读产品定价",
  "pp.pending": "正在解读。",
  "pp.fixField": "先修正“{field}”。",
  "pp.missingField": "还缺“{field}”，填完全部输入即显示结果。",
  "pp.stale": "输入已更改，请重新解读",
  "pp.issue.required": "请填写。",
  "pp.issue.invalid": "请输入数字，最多 2 位小数、20 个字符。",
  "pp.issue.invalidWhole": "请输入整数，最多 20 个字符。",
  "pp.issue.range": "须在 {min} 到 {max} 之间。",
  "pp.costPlus": "成本加成定价",
  "pp.targetCosting": "目标成本",
  "pp.item": "项目",
  "pp.amount": "金额",
  "pp.signNote": "负数带负号。",
  "pp.row.unitVariableCost": "单位变动成本",
  "pp.row.unitFixedOverhead": "单位固定制造费用",
  "pp.row.unitManufacturingCost": "单位制造成本",
  "pp.row.fullCostPlusPrice": "完全成本加成价格",
  "pp.row.variableCostPlusPrice": "变动成本加成价格",
  "pp.row.targetPrice": "目标价格",
  "pp.row.unitTargetProfit": "减：单位目标利润",
  "pp.row.targetCost": "目标成本",
  "pp.row.costGap": "成本差距（单位制造成本 − 目标成本）",
  "pp.simplified":
    "销售和管理费用不计入单位成本，这是教学简化：变动成本加成的基数也只用单位变动制造成本，不含变动销售和管理费用（教材中变动成本加成的基数有时包含它们）。",
} as const satisfies Record<ProductPricingKey, string>;

export type ProductPricingText = PageText<ProductPricingKey>;
export type { ProductPricingKey };

/** The page's text function: its own keys, else the shared label. */
export const productPricingPageText = (language: Language): ProductPricingText =>
  pageText({ zh: productPricingZh, en: productPricingEn }, language);
