// FAMA-79 (D1315): the business-combination page's Chinese text and its text function; the
// English text is business-combination-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import {
  type BusinessCombinationKey,
  businessCombinationEn,
} from "./business-combination-labels-en.ts";

export const businessCombinationZh = {
  "bcm.title": "企业合并",
  "bcm.results": "计算结果",
  "bcm.description":
    "计算以银行存款取得控制权的企业合并在合并日的初始计量：非同一控制下的合并成本与商誉，或同一控制下的初始投资成本与差额去向，并列出合并日分录；每个数字都可以手算复核。",
  "bcm.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证；分录表只显示。",
  "bcm.privacy":
    "发送给 AI：发送合并类型、支付的对价、取得的股权比例、被合并方账面净资产、可辨认净资产公允价值与合并方资本公积（股本溢价），以及本页计算结果。不发合并日分录、公司名称、科目余额、凭证、台账数据与样例编号。",
  "bcm.teachingTitle": "教学提示",
  "bcm.teachingSummary":
    "同一控制下，合并方按被合并方账面净资产的份额确认长期股权投资，与对价的差额调整所有者权益；非同一控制下按合并成本入账，超过可辨认净资产公允价值份额的差额为商誉。",
  "bcm.inputs": "输入",
  "bcm.assume.scope":
    "本页计算控股合并在合并日的初始计量：合并方或购买方以银行存款一次支付对价，取得被合并方 50% 以上的股权。",
  "bcm.controlType": "合并类型",
  "bcm.controlType.nonCommon": "非同一控制下",
  "bcm.controlType.common": "同一控制下",
  "bcm.consideration": "支付的对价（银行存款）",
  "bcm.sharePercent": "取得的股权比例（%）",
  "bcm.bookNetAssets": "被合并方账面净资产",
  "bcm.fairNetAssets": "可辨认净资产公允价值",
  "bcm.sharePremium": "合并方资本公积（股本溢价）",
  "bcm.sample": "载入教学样例 FA-39",
  "bcm.explain": "解读企业合并",
  "bcm.pending": "正在解读。",
  "bcm.fixField": "先修正“{field}”。",
  "bcm.missingField": "还缺“{field}”，填完全部输入即显示结果。",
  "bcm.stale": "输入已更改，请重新解读",
  "bcm.issue.required": "请填写。",
  "bcm.issue.invalid": "请输入数字，最多 2 位小数、20 个字符。",
  "bcm.issue.range": "须在 {min} 到 {max} 之间。",
  "bcm.item": "项目",
  "bcm.value": "值",
  "bcm.costTable": "合并成本与商誉",
  "bcm.row.cost": "合并成本",
  "bcm.row.fairShare": "可辨认净资产公允价值份额",
  "bcm.row.goodwill": "商誉",
  "bcm.row.bargainGain": "计入营业外收入",
  "bcm.row.nonControllingInterest": "少数股东权益",
  "bcm.initialTable": "初始投资成本与差额",
  "bcm.row.bookShare": "初始投资成本",
  "bcm.row.paid": "支付的对价",
  "bcm.row.difference": "差额",
  "bcm.row.premiumReduced": "冲减资本公积（股本溢价）",
  "bcm.row.retainedReduced": "冲减留存收益",
  "bcm.row.premiumAdded": "计入资本公积（股本溢价）",
  "bcm.entryTable": "合并日分录（只显示，不过账）",
  "bcm.col.side": "借 / 贷",
  "bcm.col.account": "科目",
  "bcm.col.amount": "金额",
  "bcm.side.debit": "借",
  "bcm.side.credit": "贷",
  "bcm.account.investment": "长期股权投资",
  "bcm.account.cash": "银行存款",
  "bcm.account.sharePremium": "资本公积——股本溢价",
  "bcm.account.retainedEarnings": "盈余公积、利润分配——未分配利润",
  "bcm.note.cash": "对价只有银行存款，不考虑发行股票或债券、直接相关费用与或有对价。",
  "bcm.note.once": "一次交易取得控制，不处理分步合并。",
  "bcm.note.book":
    "同一控制下“账面净资产”指被合并方在最终控制方合并财务报表中的账面价值，本页直接输入。",
  "bcm.note.consolidated":
    "非同一控制下的商誉与营业外收入只在合并财务报表中体现，个别报表的长期股权投资按合并成本入账。",
  "bcm.note.nci": "少数股东权益按可辨认净资产公允价值的份额计量。",
  "bcm.note.allFields":
    "两种类型都要填全部 5 个数，便于切换对照：同一控制不用公允价值，非同一控制不用资本公积。",
  "bcm.note.tax": "不考虑所得税。",
} as const satisfies Record<BusinessCombinationKey, string>;

export type BusinessCombinationText = PageText<BusinessCombinationKey>;
export type { BusinessCombinationKey };

/** The page's text function: its own keys, else the shared label. */
export const businessCombinationPageText = (language: Language): BusinessCombinationText =>
  pageText({ zh: businessCombinationZh, en: businessCombinationEn }, language);
