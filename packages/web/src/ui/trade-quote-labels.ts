// QUO-01 销售报价页的文案，随本页的懒加载 chunk 下载（PG-05：入口只增加导航 label）。
import type { Language } from "./labels.ts";
import { orderLabel, type TradeOrderKey } from "./trade-order-labels.ts";

export const tradeQuoteEn = {
  "tquo.title": "Sales quotes",
  "tquo.description":
    "Enter a sales quote with a validity date, look it up, and convert it to a sales order.",
  "tquo.teachingTitle": "Teaching note",
  "tquo.teaching":
    "A quote does not post and creates no journal or open item. The server calculates its amounts, as for an order. A quote is never edited: it can only be converted, once, to a sales order dated within its validity. The order is priced again on its own order date, so a tax rate that changed since the quote applies to the order; the quote keeps its original amounts.",
  "tquo.quoteId": "Quote number",
  "tquo.customer": "Customer",
  "tquo.quoteDate": "Quote date",
  "tquo.validUntil": "Valid until",
  "tquo.saved": "Quote {quoteId} saved.",
  "tquo.list": "Quotes",
  "tquo.listEmpty": "This company has no quotes yet.",
  "tquo.status": "Status",
  "tquo.status.open": "Open",
  "tquo.status.expired": "Expired",
  "tquo.status.converted": "Converted",
  "tquo.detail": "Quote {quoteId}",
  "tquo.close": "Close",
  "tquo.notFound": "No quote with this number exists in this company.",
  "tquo.convertTitle": "Convert to sales order",
  "tquo.convertNote":
    "The order is priced again with the master data and tax rates of its order date. A quote converts once.",
  "tquo.orderId": "Order number",
  "tquo.orderDate": "Order date",
  "tquo.convert": "Convert to order",
  "tquo.converting": "Converting…",
  "tquo.convertedTo": "Converted to order {orderId}.",
  "tquo.toOrder": "Open the order",
  "tquo.expiredReason": "The quote expired on {validUntil} and can no longer be converted.",
  "tquo.convertUncertain":
    "The conversion result is unknown. Converting again with the same order number is safe: no second order is created.",
} as const;

export const tradeQuoteZh: Record<keyof typeof tradeQuoteEn, string> = {
  "tquo.title": "销售报价单",
  "tquo.description": "录入带有效期的销售报价，查看报价，并把报价转为销售订单。",
  "tquo.teachingTitle": "教学说明",
  "tquo.teaching":
    "报价不过账，不生成凭证或未结项。金额与订单一样由服务端计算。报价不能修改，只能在有效期内转为销售订单，且只能转一次。订单按自己的订单日期重新计价：报价之后税率有变化时，订单用新税率，报价保留原金额。",
  "tquo.quoteId": "报价号",
  "tquo.customer": "客户",
  "tquo.quoteDate": "报价日期",
  "tquo.validUntil": "有效至",
  "tquo.saved": "报价 {quoteId} 已保存。",
  "tquo.list": "报价列表",
  "tquo.listEmpty": "本公司还没有报价。",
  "tquo.status": "状态",
  "tquo.status.open": "有效",
  "tquo.status.expired": "已过期",
  "tquo.status.converted": "已转订单",
  "tquo.detail": "报价 {quoteId}",
  "tquo.close": "关闭",
  "tquo.notFound": "本公司没有此报价号。",
  "tquo.convertTitle": "转为销售订单",
  "tquo.convertNote": "订单按订单日期的主数据和税率重新计价。一张报价只能转一次。",
  "tquo.orderId": "订单号",
  "tquo.orderDate": "订单日期",
  "tquo.convert": "转为订单",
  "tquo.converting": "正在转换…",
  "tquo.convertedTo": "已转为订单 {orderId}。",
  "tquo.toOrder": "查看订单",
  "tquo.expiredReason": "报价已于 {validUntil} 过期，不能再转为订单。",
  "tquo.convertUncertain": "转换结果未知。用相同订单号再次转换是安全的：不会生成第二张订单。",
};

// Quote wording for the order form parts this page reuses; every other tord key reads as is.
const orderWordingEn: Partial<Record<TradeOrderKey, string>> = {
  "tord.entry": "New quote",
  "tord.lines": "Quote lines",
  "tord.save": "Save quote",
  "tord.saving": "Saving quote…",
  "tord.discardConfirm": "Discard the unsaved quote draft?",
  "tord.leaveConfirm": "The quote draft is not saved. Leave and discard it?",
  "tord.amountsAfterSave":
    "Amounts are calculated by the server; preview them or save the quote to see them.",
  "tord.previewNote":
    "Not saved and the quote number is not reserved. Changing any field clears the preview; after saving, the saved amounts apply.",
  "tord.uncertain":
    "The save result is unknown. Saving the same quote again is safe: an identical quote is not created twice.",
  "tord.issue.reference": "Not found, or not effective on the quote date.",
  "tord.issue.party": "The partner is not a customer with a receivables posting profile.",
  "tord.issue.product": "Quotes need a service product.",
  "tord.issue.duplicate": "This number already exists with different content.",
  "tord.issue.missingTax": "No effective tax code or rate on the quote date.",
};

const orderWordingZh: Partial<Record<TradeOrderKey, string>> = {
  "tord.entry": "新建报价",
  "tord.lines": "报价行",
  "tord.save": "保存报价",
  "tord.saving": "正在保存报价…",
  "tord.discardConfirm": "放弃未保存的报价草稿？",
  "tord.leaveConfirm": "报价草稿尚未保存。离开并放弃草稿？",
  "tord.amountsAfterSave": "金额由服务端计算，预览或保存报价后显示。",
  "tord.previewNote": "预览不保存，也不占用报价号。改动任一字段即清除预览；保存后以保存结果为准。",
  "tord.uncertain": "保存结果未知。可再次保存：内容相同的报价不会重复创建。",
  "tord.issue.reference": "不存在，或在报价日期不生效。",
  "tord.issue.party": "该伙伴不是有应收过账配置的客户。",
  "tord.issue.product": "报价需要服务商品。",
  "tord.issue.duplicate": "该编号已存在且内容不同。",
  "tord.issue.missingTax": "报价日期没有生效的税码或税率。",
};

export type TradeQuoteKey = keyof typeof tradeQuoteEn;
type Params = Readonly<Record<string, string | number>>;
const quoteResources = { zh: tradeQuoteZh, en: tradeQuoteEn } as const;
const orderWording = { zh: orderWordingZh, en: orderWordingEn } as const;

const fill = (text: string, params: Params) =>
  text.replace(/\{([^{}]+)\}/g, (_match, name: string) => String(params[name] ?? `{${name}}`));

const isQuoteKey = (key: string): key is TradeQuoteKey => key in tradeQuoteEn;

/** Quote page text: its own keys, then the order keys in quote wording, then the order text. */
export function quoteLabel(
  language: Language,
  key: TradeQuoteKey | TradeOrderKey,
  params: Params = {},
): string {
  if (isQuoteKey(key)) return fill(quoteResources[language][key], params);
  const reworded = orderWording[language][key];
  return reworded === undefined ? orderLabel(language, key, params) : fill(reworded, params);
}
