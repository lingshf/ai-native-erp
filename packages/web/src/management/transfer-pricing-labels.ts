// FAMA-27 (D1017): the transfer-pricing page's Chinese text and its text function; the English
// text is transfer-pricing-labels-en.ts, beside it so each file stays within 250 lines.
import type { Language } from "../ui/labels.ts";
import { type PageText, pageText } from "./page-text.ts";
import { type TransferPricingKey, transferPricingEn } from "./transfer-pricing-labels-en.ts";

export const transferPricingZh = {
  "transfer.title": "转移定价：利润中心之间的内部价格",
  "transfer.description":
    "转移价格只在两个部门之间分配利润，不改变公司整体利润；价格落在最低价与最高价之间，双方才都愿意交易。",
  "transfer.noJournal": "本页只计算，不读公司账簿，也不生成凭证。",
  "transfer.teachingTitle": "教学提示",
  "transfer.teaching":
    "卖方最低价 = 单位变动成本 + 单位机会成本（因转移让出的对外销售的边际贡献，按转移数量分摊）；买方最高价 = 外购价。",
  "transfer.inputs": "输入",
  "transfer.assumptions":
    "假设：数量固定，全部转移或全不转移；卖方产能不足时先让出对外销售；市价是卖方对外的售价；成本加成价按全部成本（变动 + 固定）加成。",
  "transfer.block.seller": "卖方部门",
  "transfer.block.buyer": "买方部门",
  "transfer.field.quantity": "转移数量",
  "transfer.field.idleCapacity": "剩余产能",
  "transfer.field.marketPrice": "市价",
  "transfer.field.variableCost": "单位变动成本",
  "transfer.field.fixedCostPerUnit": "单位固定成本",
  "transfer.field.markupRate": "加成率（%）",
  "transfer.field.buyerOutsidePrice": "外购价",
  "transfer.hint.quantity": "买方需要的件数，整数",
  "transfer.hint.idleCapacity": "不影响对外销售即可多生产的数量",
  "transfer.hint.marketPrice": "卖方对外的单位售价",
  "transfer.hint.variableCost": "卖方每多生产一件增加的成本",
  "transfer.hint.fixedCostPerUnit": "只用于成本加成价",
  "transfer.hint.markupRate": "在全部成本上的加成，0 到 1,000",
  "transfer.hint.buyerOutsidePrice": "买方向外部供应商购买的单价",
  "transfer.sample": "载入教学样例 MA-14",
  "transfer.issue.invalid_integer": "请输入整数。",
  "transfer.issue.invalid_decimal": "请输入最多 2 位小数的数字。",
  "transfer.issue.too_large": "超出上限（不超过 {limit}）。",
  "transfer.issue.too_small": "须大于 0。",
  "transfer.issue.too_small_zero": "不能为负数。",
  "transfer.incomplete": "填好全部七项，结果随即显示。",
  "transfer.explain": "让 AI 解读这次转移定价",
  "transfer.explainBlocked": "改正输入后才能让 AI 解读。",
  "transfer.results": "转移定价",
  "transfer.range": "可接受的价格区间",
  "transfer.minimum": "最低价 {price}",
  "transfer.minimumBasis": "（单位变动成本 {variable} + 单位机会成本 {opportunity}）",
  "transfer.maximum": "最高价 {price}",
  "transfer.maximumBasis": "（买方外购价）",
  "transfer.company": "公司整体利润变化：{change}",
  "transfer.noRange":
    "最低价 {minimum} 高于最高价 {maximum}，没有双方都能接受的价格；不转移对公司有利。",
  "transfer.noRangeRounded":
    "最低价按未舍入值高于最高价 {maximum}，没有双方都能接受的价格；不转移对公司有利。",
  "transfer.table": "三种转移价对照",
  "transfer.column.method": "口径",
  "transfer.column.price": "转移价",
  "transfer.column.sellerGain": "卖方利润变化",
  "transfer.column.buyerGain": "买方利润变化",
  "transfer.column.seller": "卖方",
  "transfer.column.buyer": "买方",
  "transfer.column.outcome": "结果",
  "transfer.method.market": "市价",
  "transfer.method.costPlus": "成本加成价",
  "transfer.method.negotiated": "协商价",
  "transfer.noNegotiated": "没有双方都能接受的价格",
  "transfer.change.gain": "{value}，增加",
  "transfer.change.loss": "{value}，减少",
  "transfer.change.zero": "{value}，不变",
  "transfer.change.slightGain": "{value}，按未舍入值略增",
  "transfer.change.slightLoss": "{value}，按未舍入值略减",
  "transfer.minimumName": "最低价",
  "transfer.maximumName": "最高价",
  "transfer.compare": "{price} {sign} {bound} {limit}",
  "transfer.compareEqual": "等于{bound} {limit}，利润不变",
  "transfer.compareAbove": "按未舍入值高于{bound} {limit}",
  "transfer.compareBelow": "按未舍入值低于{bound} {limit}",
  "transfer.then": "，",
  "transfer.accept": "接受",
  "transfer.reject": "拒绝",
  "transfer.transfers": "转移",
  "transfer.noTransfer": "不转移",
  "transfer.conflict": "目标不一致",
  "transfer.conflictText":
    "：这笔转移让公司整体利润{company}，但按{method} {price}，{side}利润{change}，{side}经理会拒绝。",
  "transfer.side.seller": "卖方",
  "transfer.side.buyer": "买方",
  "transfer.word.gain": "增加 {value}",
  "transfer.word.loss": "减少 {value}",
  "transfer.word.zero": "不变",
  "transfer.word.slightGain": "按未舍入值略增",
  "transfer.word.slightLoss": "按未舍入值略减",
  "transfer.principlesTitle": "会计原理",
  "transfer.principlesRange":
    "最低价是卖方不吃亏的价格：变动成本加上让出外销而少赚的边际贡献；有足够剩余产能时机会成本为 0。最高价是买方不吃亏的价格，即外购价。公司整体的得失只取决于这两者，与转移价无关。",
  "transfer.principlesMethods":
    "市价客观，但未必存在完全相同的外部市场；全部成本加成简单，却可能高于外购价，使买方拒绝对公司有利的转移；协商价落在区间内，双方都接受，但需要双方了解彼此的成本与外部价格。",
  "transfer.principlesMa13":
    "与 MA-13 对照：那里同一项目因考核指标不同而决定相反；这里同一笔转移因价格不同而决定相反，两者都是部门业绩评价与公司目标不一致。",
} as const satisfies Record<TransferPricingKey, string>;

export type TransferPricingText = PageText<TransferPricingKey>;
export type { TransferPricingKey };

/** The page's text function: its own keys, else the shared label. */
export const transferPricingText = (language: Language): TransferPricingText =>
  pageText({ zh: transferPricingZh, en: transferPricingEn }, language);
