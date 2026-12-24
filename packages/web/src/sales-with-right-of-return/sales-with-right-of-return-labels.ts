// FAMA-94 (D1352): the right-of-return page's Chinese text and its text function; the English
// text is sales-with-right-of-return-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import {
  type SalesWithRightOfReturnKey,
  salesWithRightOfReturnEn,
} from "./sales-with-right-of-return-labels-en.ts";

export const salesWithRightOfReturnZh = {
  "swr.title": "附退货条款的销售",
  "swr.description":
    "由销售数量、单位售价、单位成本与销售时预计退货率，算出销售时确认的应付退货款、应收退货成本、收入与成本；再按资产负债表日重估的退货率调整；最后按退货期满实际退货数量结算。每个数字都可以手算复核。",
  "swr.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "swr.privacy":
    "发送给 AI：发送销售数量、单位售价、单位成本、销售时与资产负债表日的退货率和实际退货数量，以及本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "swr.teachingTitle": "教学提示",
  "swr.teachingSummary":
    "附有销售退回条款的销售，按预期有权收取的对价确认收入，预计退回部分确认为应付退货款。",
  "swr.inputs": "输入",
  "swr.group.atSale": "销售时",
  "swr.group.afterSale": "资产负债表日与退货期满",
  "swr.quantitySold": "销售数量（件）",
  "swr.unitPrice": "单位售价",
  "swr.unitCost": "单位成本",
  "swr.expectedReturnRate": "销售时预计退货率（%）",
  "swr.revisedReturnRate": "资产负债表日退货率（%）",
  "swr.unitsReturned": "退货期满实际退货数量（件）",
  "swr.sample": "载入教学样例 FA-46",
  "swr.explain": "解读附退货条款的销售",
  "swr.pending": "正在解读。",
  "swr.outOfScope": "不在本页范围，先修改输入",
  "swr.fixField": "先修正“{field}”。",
  "swr.missingField": "还缺“{field}”，填完全部输入即显示结果。",
  "swr.stale": "输入已更改，请重新解读",
  "swr.issue.required": "请填写。",
  "swr.issue.invalid": "请输入数字，最多 2 位小数、20 个字符。",
  "swr.issue.whole": "请输入整数，最多 20 个字符。",
  "swr.issue.range": "须在 {min} 到 {max} 之间。",
  "swr.rule.returned_exceeds_sold": "实际退货数量超过销售数量，先修改输入",
  "swr.results": "计算结果",
  "swr.item": "项目",
  "swr.refund": "应付退货款与应收退货成本",
  "swr.col.refundLiability": "应付退货款",
  "swr.col.returnAsset": "应收退货成本",
  "swr.revenue": "收入与成本",
  "swr.col.revenue": "收入",
  "swr.col.cost": "成本",
  "swr.row.atSale": "销售时确认",
  "swr.row.change": "资产负债表日调整",
  "swr.row.balance": "资产负债表日余额",
  "swr.row.returned": "减：实际退货",
  "swr.row.left": "退货期满差额",
  "swr.row.settlement": "退货期满调整",
  "swr.row.total": "累计确认",
  "swr.rounding": "各值由精确值分别舍入，同一列相加可能与小计或累计相差 0.01。",
  "swr.scope": "本页口径：",
  "swr.scope.netOfTax": "售价与成本都不含增值税；本页不计算销项税。",
  "swr.scope.rates": "退货率由用户输入，本页不判断其合理性。",
  "swr.scope.oneDate": "只有一个资产负债表日（销售日 → 资产负债表日 → 退货期满）。",
  "swr.scope.returnAsset": "应收退货成本 = 预计退回商品的成本，不扣收回成本与价值损失。",
  "swr.scope.trade": "已发生退货的单据（贷项、入库）在贸易模块处理；本页不生成凭证。",
  "swr.scope.rounding":
    "每个值由精确值各自舍入一次：同一列相加可能与小计或累计相差 0.01；论断按精确值判定。",
} as const satisfies Record<SalesWithRightOfReturnKey, string>;

export type SalesWithRightOfReturnText = PageText<SalesWithRightOfReturnKey>;
export type { SalesWithRightOfReturnKey };

/** The page's text function: its own keys, else the shared label. */
export const salesWithRightOfReturnPageText = (language: Language): SalesWithRightOfReturnText =>
  pageText({ zh: salesWithRightOfReturnZh, en: salesWithRightOfReturnEn }, language);
