// FX-08a/08b 贸易页的外币文案（汇率行、会计币金额、已实现损益与外币录入），只随 FX 懒加载 chunk（D830）下载。
// 同一错误码的中英文与 FX-08c 重估页（fx-revaluation-labels.ts）一致（验收 x1）。
import type { Language } from "./labels.ts";

export const tradeFxEn = {
  "tfx.spot": "Spot",
  "tfx.closing": "Closing",
  "tfx.factor": "factor",
  "tfx.accounting": "Accounting-currency amounts",
  "tfx.realizedGain": "Realized gain",
  "tfx.realizedLoss": "Realized loss",
  "tfx.currency": "Currency",
  "tfx.moreCurrencies": "Load more currencies",
  "tfx.rateMissing": "No {currency} {type} rate on {date}",
  "tfx.enterRate": "Enter the rate",
  "tfx.rateStale":
    "The rate was corrected and previewed again with the new version. Confirm again.",
  "tfx.currencyUnknown":
    "The currency is not registered or is inactive. Register it on the Exchange rates page first.",
  "tfx.policyMissing":
    "No exchange difference accounts are set. Set them on the FX revaluation page first.",
  "tfx.cashCurrency": "The cash account's currency does not match the document currency.",
  "tfx.amountZero": "The accounting-currency amount is 0. Adjust the amount.",
  "tfx.itemSourceMissing": "The source document of this item is missing. Refresh and try again.",
  "tfx.settlementBeforeRevaluation":
    "The date is before the latest FX revaluation. Change the date, or cancel that revaluation first.",
  "tfx.paid": "Paid",
  "tfx.discount": "Cash discount",
  "tfx.advance": "Advance",
  "tfx.changeTitle": "Change currency?",
  "tfx.changeBody": "The selected open items are in another currency and will be cleared.",
  "tfx.change": "Change and clear",
  "tfx.keep": "Keep",
};

export const tradeFxZh: Record<keyof typeof tradeFxEn, string> = {
  "tfx.spot": "即期",
  "tfx.closing": "期末",
  "tfx.factor": "因子",
  "tfx.accounting": "会计币金额",
  "tfx.realizedGain": "已实现收益",
  "tfx.realizedLoss": "已实现损失",
  "tfx.currency": "币种",
  "tfx.moreCurrencies": "加载更多币种",
  "tfx.rateMissing": "{date} 没有 {currency} {type}汇率",
  "tfx.enterRate": "去录入汇率",
  "tfx.rateStale": "汇率已更正，已按新版本重新预览，请再确认",
  "tfx.currencyUnknown": "币种未登记或已停用。请先在汇率页登记该币种。",
  "tfx.policyMissing": "未设置汇兑差额科目。请先在汇率重估页设置。",
  "tfx.cashCurrency": "现金科目的币种与单据币种不符。",
  "tfx.amountZero": "会计币金额为 0，请调整金额。",
  "tfx.itemSourceMissing": "该未结项的原单据缺失。请刷新后重试。",
  "tfx.settlementBeforeRevaluation": "日期早于最近一次汇率重估。请改日期，或先取消该重估。",
  "tfx.paid": "付款额",
  "tfx.discount": "现金折扣",
  "tfx.advance": "预收/预付金额",
  "tfx.changeTitle": "更换币种？",
  "tfx.changeBody": "已选未结项属于原币种，更换后将清空。",
  "tfx.change": "更换并清空",
  "tfx.keep": "保留",
};

export type TradeFxKey = keyof typeof tradeFxEn;
const resources = { en: tradeFxEn, zh: tradeFxZh } as const;

export function fxLabel(
  language: Language,
  key: TradeFxKey,
  params: Readonly<Record<string, string>> = {},
): string {
  return resources[language][key].replace(/\{(\w+)\}/gu, (_m, name: string) => params[name] ?? "");
}
