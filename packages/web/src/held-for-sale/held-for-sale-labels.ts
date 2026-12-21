// FAMA-64 (D1256): the held-for-sale page's Chinese text and its text function; the English text
// is held-for-sale-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { type HeldForSaleKey, heldForSaleEn } from "./held-for-sale-labels-en.ts";

export const heldForSaleZh = {
  "hfs.title": "持有待售资产",
  "hfs.results": "计算结果",
  "hfs.description":
    "一项非流动资产划分为持有待售（CAS 42）：按账面价值与公允价值减去出售费用后的净额孰低计量，再在其后的第一个资产负债表日重新计量；每个数字都可以手算复核。",
  "hfs.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "hfs.privacy":
    "发送给 AI：发送资产的原值、累计折旧、划分前减值，划分时与资产负债表日的公允价值和出售费用，以及本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "hfs.teachingTitle": "教学提示",
  "hfs.teachingSummary":
    "划分时净额低于账面价值的，减记到净额，此后不再计提折旧。资产负债表日净额继续下降的继续减记；回升的只在划分后确认的减值内转回，账面价值不超过划分时的账面价值。",
  "hfs.inputs": "输入",
  "hfs.assume.scope":
    "本页只算一项资产划分为持有待售及其后的第一个资产负债表日；不含处置组、终止经营、出售与不再划分为持有待售。",
  "hfs.assume.depreciation": "划分前的账面价值由题面给出，本页不计算折旧。",
  "hfs.assume.prior": "划分前已计提的减值在本页不转回。",
  "hfs.group.before": "划分前",
  "hfs.group.classification": "划分时",
  "hfs.group.closing": "资产负债表日",
  "hfs.cost": "原值",
  "hfs.accumulatedDepreciation": "累计折旧",
  "hfs.priorImpairment": "划分前已计提的减值",
  "hfs.classificationFairValue": "划分时公允价值",
  "hfs.classificationCostsToSell": "划分时出售费用",
  "hfs.closingFairValue": "资产负债表日公允价值",
  "hfs.closingCostsToSell": "资产负债表日出售费用",
  "hfs.sample": "载入教学样例 FA-33",
  "hfs.explain": "解读持有待售资产",
  "hfs.pending": "正在解读。",
  "hfs.fixFields": "先修正输入",
  "hfs.incomplete": "填完全部输入即显示结果。",
  "hfs.outOfScope": "不在本页范围，先修改输入",
  "hfs.stale": "输入已更改，请重新解读",
  "hfs.issue.required": "请填写。",
  "hfs.issue.invalid": "请输入数字，最多 2 位小数、20 个字符。",
  "hfs.issue.range": "须在 {min} 到 {max} 之间。",
  "hfs.rule.book_value_negative": "累计折旧与划分前减值之和超过原值",
  "hfs.rule.classification_net_negative": "划分时出售费用超过公允价值",
  "hfs.rule.closing_net_negative": "资产负债表日出售费用超过公允价值",
  "hfs.measurement": "持有待售资产的计量",
  "hfs.item": "项目",
  "hfs.amount": "金额",
  "hfs.row.bookValue": "划分前账面价值",
  "hfs.row.classificationNet": "划分时公允价值减去出售费用后的净额",
  "hfs.row.classificationImpairment": "划分时减记",
  "hfs.row.carryingAmountAfterClassification": "划分后账面价值",
  "hfs.row.closingNet": "资产负债表日公允价值减去出售费用后的净额",
  "hfs.row.closingImpairment": "资产负债表日继续减记",
  "hfs.row.reversal": "转回",
  "hfs.row.unrecognisedIncrease": "不确认的净额增加",
  "hfs.row.closingCarryingAmount": "资产负债表日账面价值",
  "hfs.row.impairmentAllowance": "减值准备期末余额",
} as const satisfies Record<HeldForSaleKey, string>;

export type HeldForSaleText = PageText<HeldForSaleKey>;
export type { HeldForSaleKey };

/** The page's text function: its own keys, else the shared label. */
export const heldForSalePageText = (language: Language): HeldForSaleText =>
  pageText({ zh: heldForSaleZh, en: heldForSaleEn }, language);
