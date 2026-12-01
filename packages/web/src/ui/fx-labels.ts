// FX-03 汇率页的文案（fx 设计 §11.3），随本页的懒加载 chunk 下载（入口只增加导航 label `shell.fxRates`）。
// `label` 经 ./index.ts 引入：直接引 ./labels.ts 会让 rolldown 把 React 与 MessageBar 拆出入口成共享 chunk（#537 评审）。
import { type Language, label } from "./index.ts";

export const fxEn = {
  "fx.title": "Exchange rates",
  "fx.teachingTitle": "Teaching note",
  "fx.teaching.rates":
    "The source currency is the currency on a document; the accounting currency is the currency of the books. An invoice converts at that day's spot rate and keeps it; changing a rate later never changes issued documents.",
  "fx.currency": "Currency",
  "fx.scale": "Decimals",
  "fx.status": "Status",
  "fx.active": "Active",
  "fx.inactive": "Deactivated",
  "fx.accounting": "Accounting currency",
  "fx.recordedAt": "Recorded at",
  "fx.loadMoreCurrencies": "Load more currencies",
  "fx.addCurrency": "Add currency",
  "fx.code": "Code (3 capital letters)",
  "fx.deactivate": "Deactivate",
  "fx.deactivateConfirm":
    "Deactivate {code}? No new rates can be entered for it; its history stays readable.",
  "fx.deactivated": "{code} is deactivated.",
  "fx.rates": "Rates",
  "fx.rateType": "Rate type",
  "fx.rateType.spot": "Spot",
  "fx.rateType.closing": "Closing",
  "fx.source": "Source currency",
  "fx.from": "Valid from (earliest)",
  "fx.validFrom": "Valid from",
  "fx.rate": "Rate",
  "fx.factor": "Per units",
  "fx.note": "Note",
  "fx.version": "Version",
  "fx.save": "Save",
  "fx.saved": "Saved as {date} v{n}.",
  "fx.current": "Current",
  "fx.corrected": "Corrected (v{n})",
  "fx.nextPage": "Next page",
  "fx.choose": "Choose a source currency",
  "fx.addFirst": "Add a foreign currency first; rates are entered against it.",
  "fx.noRates": "No {currency} {type} rates yet. Save the first rate above.",
  "fx.addressCurrency": "The currency {code} in the address is unavailable; switched to {next}.",
  "fx.rateHint": "Enter the rate: digits and at most one decimal point.",
  "fx.error.format": "Check this field's format and save again.",
  "fx.error.currencyUnknown": "The currency is not registered or is deactivated. Add it first.",
  "fx.error.duplicate": "This currency is already registered; choose it from the list.",
  "fx.error.accounting": "The accounting currency cannot be deactivated.",
};

export const fxZh: Record<FxKey, string> = {
  "fx.title": "汇率",
  "fx.teachingTitle": "教学提示",
  "fx.teaching.rates":
    "原币是单据上的币种，会计币是账簿的币种。开票时按当天的即期汇率把原币换成会计币并固定下来；以后改汇率不会改已开的单据。",
  "fx.currency": "币种",
  "fx.scale": "精度",
  "fx.status": "状态",
  "fx.active": "启用",
  "fx.inactive": "已停用",
  "fx.accounting": "会计币",
  "fx.recordedAt": "记录时间",
  "fx.loadMoreCurrencies": "加载更多币种",
  "fx.addCurrency": "新增币种",
  "fx.code": "代码（3 位大写字母）",
  "fx.deactivate": "停用",
  "fx.deactivateConfirm": "停用 {code}？停用后不能再录入它的汇率，历史汇率仍可查看。",
  "fx.deactivated": "{code} 已停用。",
  "fx.rates": "汇率",
  "fx.rateType": "类型",
  "fx.rateType.spot": "即期",
  "fx.rateType.closing": "期末",
  "fx.source": "原币",
  "fx.from": "起始生效日",
  "fx.validFrom": "生效日",
  "fx.rate": "汇率",
  "fx.factor": "因子",
  "fx.note": "备注",
  "fx.version": "版本",
  "fx.save": "保存",
  "fx.saved": "已保存为 {date} v{n}。",
  "fx.current": "当前版本",
  "fx.corrected": "已更正（v{n}）",
  "fx.nextPage": "下一页",
  "fx.choose": "请选择原币",
  "fx.addFirst": "先新增外币，再按它录入汇率。",
  "fx.noRates": "还没有 {currency} {type} 汇率。在上方保存第一条。",
  "fx.addressCurrency": "地址中的原币 {code} 不可用，已改为 {next}。",
  "fx.rateHint": "请输入汇率：只用数字和一个小数点。",
  "fx.error.format": "格式不正确，请按提示修改后再保存。",
  "fx.error.currencyUnknown": "币种未登记或已停用，请先新增币种。",
  "fx.error.duplicate": "该币种已登记，请在列表中直接选用。",
  "fx.error.accounting": "会计币不能停用。",
};

export type FxKey = keyof typeof fxEn;
/** Shared labels this page shows as they are. */
type SharedKey =
  | "master.company"
  | "master.loading"
  | "master.error"
  | "master.retry"
  | "master.cancel";
type Params = Readonly<Record<string, string | number>>;
export type FxText = (key: FxKey | SharedKey, params?: Params) => string;

const resources = { zh: fxZh, en: fxEn } as const;
const fill = (text: string, params: Params) =>
  text.replace(/\{([^{}]+)\}/g, (_match, name: string) => String(params[name] ?? `{${name}}`));
const isFxKey = (key: string): key is FxKey => key in fxEn;

/** The page's text function: its own keys, else the shared label. */
export function fxText(language: Language): FxText {
  return (key, params = {}) =>
    isFxKey(key) ? fill(resources[language][key], params) : label(language, key);
}
