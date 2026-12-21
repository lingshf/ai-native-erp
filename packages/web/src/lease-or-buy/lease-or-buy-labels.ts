// FAMA-77 (D1311): the lease-or-buy page's Chinese text and its text function; the English text
// is lease-or-buy-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { type LeaseOrBuyKey, leaseOrBuyEn } from "./lease-or-buy-labels-en.ts";

export const leaseOrBuyZh = {
  "lb.title": "租赁或购买决策",
  "lb.description":
    "从承租人角度，比较借款购买设备与租赁设备两种方式税后现金流出的现值；每个数字都可以手算复核。",
  "lb.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "lb.privacy":
    "发送给 AI：发送设备购置成本、税法折旧年限、租期、每年年末租金、期末残值变现收入、所得税税率、税前借款利率与残值折现率，以及本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "lb.teachingTitle": "教学提示",
  "lb.teachingSummary":
    "净租赁优势 = 购买的净成本现值 − 税后租金现值，为正时租赁更划算。租金与折旧抵税用税后借款利率折现，期末残值用风险更高的项目报酬率折现。",
  "lb.inputs": "输入",
  "lb.assume.scope":
    "本页从承租人角度比较借款购买与租赁两种取得设备使用权的方式，只比较两者不同的现金流。",
  "lb.group.asset": "设备与租期",
  "lb.group.cash": "租金与残值",
  "lb.group.rates": "税率与折现率",
  "lb.purchaseCost": "设备购置成本",
  "lb.taxLife": "税法折旧年限（年）",
  "lb.leaseTerm": "租期（年）",
  "lb.annualRent": "每年年末租金",
  "lb.residualProceeds": "期末残值变现收入",
  "lb.taxRate": "所得税税率（%）",
  "lb.borrowingRate": "税前借款利率（%）",
  "lb.residualRate": "残值折现率（%）",
  "lb.sample": "载入教学样例 MA-34",
  "lb.explain": "解读租赁或购买决策",
  "lb.pending": "正在解读。",
  "lb.outOfScope": "不在本页范围，先修改输入",
  "lb.fixField": "先修正“{field}”。",
  "lb.missingField": "还缺“{field}”，填完全部输入即显示结果。",
  "lb.stale": "输入已更改，请重新解读",
  "lb.issue.required": "请填写。",
  "lb.issue.invalid": "请输入数字，最多 2 位小数、20 个字符。",
  "lb.issue.invalidWhole": "请输入整数，最多 20 个字符。",
  "lb.issue.range": "须在 {min} 到 {max} 之间。",
  "lb.rule.lease_exceeds_tax_life": "租期长于税法折旧年限，先修改输入",
  "lb.results": "计算结果",
  "lb.discount": "折现参数",
  "lb.buying": "购买方案",
  "lb.leasing": "租赁方案",
  "lb.item": "项目",
  "lb.value": "值",
  "lb.signNote": "负数带负号。",
  "lb.row.afterTaxBorrowingRate": "税后借款利率（%）",
  "lb.row.annuityFactor": "年金现值系数（税后借款利率，租期）",
  "lb.row.discountFactor": "复利现值系数（残值折现率，租期）",
  "lb.row.annualDepreciation": "每年折旧",
  "lb.row.depreciationTaxShield": "每年折旧抵税",
  "lb.row.pvTaxShields": "折旧抵税现值",
  "lb.row.bookValueAtEnd": "租期末账面价值",
  "lb.row.disposalGain": "残值变现利得",
  "lb.row.gainTax": "利得所得税（负数为抵税）",
  "lb.row.afterTaxResidual": "税后残值现金流",
  "lb.row.pvResidual": "残值现值",
  "lb.row.netCostOfBuying": "购买的净成本现值",
  "lb.row.afterTaxRent": "每年税后租金",
  "lb.row.pvAfterTaxRent": "税后租金现值",
  "lb.row.netAdvantageOfLeasing": "净租赁优势（购买的净成本现值 − 税后租金现值）",
  "lb.notes": "教学简化",
  "lb.note.rent": "租金每年年末支付，可在税前全额扣除。",
  "lb.note.depreciation": "购买方按税法折旧年限直线计提折旧，税法残值为 0。",
  "lb.note.residual":
    "租期末设备按“期末残值变现收入”出售，变现收入与租期末账面价值之差按所得税税率交税或抵税。",
  "lb.note.excluded": "维修、保险等由购买方与租赁方同样承担时不计入（两方案相同，不影响决策）。",
  "lb.note.rates":
    "租金与折旧抵税按税后借款利率折现；期末残值现金流按残值折现率（项目要求的报酬率）折现。",
  "lb.note.factors":
    "系数（年金现值系数、复利现值系数）照教材附表四舍五入到 4 位小数后再参与计算。",
} as const satisfies Record<LeaseOrBuyKey, string>;

export type LeaseOrBuyText = PageText<LeaseOrBuyKey>;
export type { LeaseOrBuyKey };

/** The page's text function: its own keys, else the shared label. */
export const leaseOrBuyPageText = (language: Language): LeaseOrBuyText =>
  pageText({ zh: leaseOrBuyZh, en: leaseOrBuyEn }, language);
