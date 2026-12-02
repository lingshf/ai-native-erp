// FX-13a (D828) 账龄的会计币文案（fx 设计 §11.2），只由报表页引入，随其懒加载 chunk 下载；
// 入口的 trade-report-labels.ts 不变（bundle 首屏 ±0）。
import type { Language } from "./index.ts";

const tradeReportFxZh = {
  "trpt.fx.accounting": "会计币 {currency}",
  "trpt.fx.total": "全部币种合计 · 会计币 {currency}",
};
const tradeReportFxEn: typeof tradeReportFxZh = {
  "trpt.fx.accounting": "Accounting {currency}",
  "trpt.fx.total": "All currencies · accounting {currency}",
};

export type TradeReportFxKey = keyof typeof tradeReportFxZh;
export type TradeReportFxText = (key: TradeReportFxKey, currency: string) => string;
const resources = { zh: tradeReportFxZh, en: tradeReportFxEn } as const;

/** The report's accounting-currency text in `language`, with `{currency}` filled in. */
export function tradeReportFxText(language: Language): TradeReportFxText {
  return (key, currency) => resources[language][key].replace("{currency}", currency);
}
