// FAMA-82 (D1321): the fair-value-measurement page's Chinese text and its text function; the
// English text is fair-value-measurement-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import {
  type FairValueMeasurementKey,
  fairValueMeasurementEn,
} from "./fair-value-measurement-labels-en.ts";

export const fairValueMeasurementZh = {
  "fvm.title": "公允价值计量",
  "fvm.description":
    "在主要市场或最有利市场计量一项资产的公允价值：比较两个市场扣除交易费用和运输费用后的净额，再按所用市场的价格减运输费用得出公允价值；每个数字都可以手算复核。",
  "fvm.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "fvm.privacy":
    "发送给 AI：发送主要市场的选择、两个市场的价格、交易费用与运输费用，以及本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "fvm.teachingTitle": "教学提示",
  "fvm.teachingSummary":
    "有主要市场就用主要市场的价格；没有时比较扣除交易费用和运输费用后的净额，选出最有利市场。公允价值只扣运输费用，不扣交易费用。",
  "fvm.inputs": "输入",
  "fvm.principalMarket": "主要市场",
  "fvm.principalMarket.none": "没有主要市场",
  "fvm.market.A": "市场 A",
  "fvm.market.B": "市场 B",
  "fvm.priceA": "市场 A 的价格",
  "fvm.transactionCostA": "市场 A 的交易费用",
  "fvm.transportCostA": "运到市场 A 的运输费用",
  "fvm.priceB": "市场 B 的价格",
  "fvm.transactionCostB": "市场 B 的交易费用",
  "fvm.transportCostB": "运到市场 B 的运输费用",
  "fvm.sample": "载入教学样例 FA-40",
  "fvm.explain": "解读公允价值计量",
  "fvm.pending": "正在解读。",
  "fvm.outOfScope": "不在本页范围，先修改输入",
  "fvm.fixField": "先修正“{field}”。",
  "fvm.missingField": "还缺“{field}”，填完全部输入即显示结果。",
  "fvm.stale": "输入已更改，请重新解读",
  "fvm.issue.required": "请填写。",
  "fvm.issue.invalid": "请输入数字，最多 2 位小数、20 个字符。",
  "fvm.issue.range": "须在 {min} 到 {max} 之间。",
  "fvm.rule.net_not_positive": "每个市场的价格都须高于交易费用与运输费用之和，先修改输入",
  "fvm.rule.markets_tied": "没有主要市场时两个市场的净额相同，无法选出最有利市场，先修改输入",
  "fvm.results": "计算结果",
  "fvm.item": "项目",
  "fvm.value": "值",
  "fvm.comparison": "两个市场的比较",
  "fvm.row.price": "价格",
  "fvm.row.transactionCost": "交易费用",
  "fvm.row.transportCost": "运输费用",
  "fvm.row.net": "净额（价格 − 交易费用 − 运输费用）",
  "fvm.row.priceLessTransport": "价格减运输费用",
  "fvm.measurement": "计量结果",
  "fvm.row.market": "计量所用市场",
  "fvm.row.basis": "依据",
  "fvm.row.fairValue": "公允价值",
  "fvm.basis.principal": "主要市场",
  "fvm.basis.mostAdvantageous": "最有利市场",
  "fvm.scope": "本页口径：",
  "fvm.scope.twoMarkets":
    "本页计量一项资产在计量日的公允价值，只比较两个可进入的市场 A、B；金额都按每单位资产填写。",
  "fvm.scope.principalChosen":
    "是否存在主要市场（交易量和交易活跃程度最高的市场）由用户选择，本页不按交易量判断。",
  "fvm.scope.costs":
    "交易费用指在该市场出售资产时直接发生的增量费用；运输费用指把资产运到该市场的费用。",
  "fvm.scope.fairValue":
    "公允价值 = 所用市场的价格 − 运输费用；交易费用不调整公允价值，只在没有主要市场时用于比较哪个市场最有利。",
  "fvm.scope.left": "不涉及公允价值层次、估值技术、非金融资产的最佳用途和其他市场参与者调整。",
  "fvm.scope.bothMarkets": "两个市场都要填全，便于切换主要市场对照。",
} as const satisfies Record<FairValueMeasurementKey, string>;

export type FairValueMeasurementText = PageText<FairValueMeasurementKey>;
export type { FairValueMeasurementKey };

/** The page's text function: its own keys, else the shared label. */
export const fairValueMeasurementPageText = (language: Language): FairValueMeasurementText =>
  pageText({ zh: fairValueMeasurementZh, en: fairValueMeasurementEn }, language);
