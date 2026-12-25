// FAMA-98 (D1364): the significant financing page's Chinese text and its text function; the
// English text is significant-financing-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import {
  type SignificantFinancingKey,
  significantFinancingEn,
} from "./significant-financing-labels-en.ts";

export const significantFinancingZh = {
  "sfc.title": "合同中存在的重大融资成分",
  "sfc.description":
    "本页对单项履约义务、一次收款的合同，按付款与转让商品的间隔与年折现率确定交易价格，并把交易价格与合同对价的差额按实际利率法逐年确认为利息收入或利息费用。每个数字都可以手算复核。",
  "sfc.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "sfc.privacy":
    "发送给 AI：发送所选付款方式、合同对价、间隔年数与折现率，以及本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "sfc.teachingTitle": "教学提示",
  "sfc.teachingSummary":
    "付款与转让商品相隔超过一年时，按现销价格确定交易价格；与合同对价的差额是间隔期内的利息。",
  "sfc.inputs": "输入",
  "sfc.group.payment": "收款",
  "sfc.group.financing": "对价与融资",
  "sfc.timing": "付款方式",
  "sfc.timing.deferred": "延期收款：先转让商品，后一次收款",
  "sfc.timing.advance": "预收款：先一次收款，后转让商品",
  "sfc.consideration": "合同对价",
  "sfc.years": "间隔年数",
  "sfc.discountRate": "折现率（%）",
  "sfc.sample": "载入教学样例 FA-48",
  "sfc.explain": "解读重大融资成分",
  "sfc.pending": "正在解读。",
  "sfc.outOfScope": "不在本页范围，先修改输入",
  "sfc.fixField": "先修正“{field}”。",
  "sfc.missingField": "还缺“{field}”，填完全部输入即显示结果。",
  "sfc.stale": "输入已更改，请重新解读",
  "sfc.issue.required": "请填写。",
  "sfc.issue.invalid": "请输入数字，最多 2 位小数、20 个字符。",
  "sfc.issue.whole": "请输入整数，最多 20 个字符。",
  "sfc.issue.range": "须在 {min} 到 {max} 之间。",
  "sfc.results": "计算结果",
  "sfc.price": "交易价格",
  "sfc.item": "项目",
  "sfc.col.amount": "金额",
  "sfc.row.consideration": "合同对价",
  "sfc.row.transactionPrice": "交易价格",
  "sfc.row.financingComponent": "融资成分",
  "sfc.schedule": "实际利率法逐年明细",
  "sfc.col.year": "年度",
  "sfc.col.deferred.opening": "期初摊余成本",
  "sfc.col.deferred.interest": "利息收入",
  "sfc.col.deferred.closing": "期末摊余成本",
  "sfc.col.advance.opening": "期初合同负债",
  "sfc.col.advance.interest": "利息费用",
  "sfc.col.advance.closing": "期末合同负债",
  "sfc.row.year": "第 {year} 年",
  "sfc.row.total": "合计",
  "sfc.scheduleNote":
    "每年期初、期末余额由精确值舍入到分，利息 = 期末 − 期初；误差不逐年累积，最后一年不倒挤。",
  "sfc.rounding": "各值由精确值分别舍入，同一列相加可能与小计或累计相差 0.01。",
  "sfc.scope": "本页口径：",
  "sfc.scope.contract":
    "合同只有一项履约义务，商品在某一时点转让；合同对价一次收取：延期收款为转让商品后 n 年收款，预收款为收款后 n 年转让商品。",
  "sfc.scope.rate": "年折现率由用户输入（与客户单独进行融资交易时的折现率），本页不判断其合理性。",
  "sfc.scope.expedient": "间隔不超过一年（本页为 1 年）时采用简化处理，不考虑重大融资成分。",
  "sfc.scope.interest":
    "延期收款时，差额为未实现融资收益，按实际利率法确认为利息收入；预收款时，差额按实际利率法确认为利息费用，计入合同负债。",
  "sfc.scope.outside": "分期收款、可变对价、折现率的确定与变更不在本页。",
  "sfc.scope.netOfTax": "金额不含增值税；本页不生成凭证。",
  "sfc.scope.rounding":
    "每个值由精确值各自舍入一次：同一列相加可能与小计或累计相差 0.01；论断按精确值判定。",
} as const satisfies Record<SignificantFinancingKey, string>;

export type SignificantFinancingText = PageText<SignificantFinancingKey>;
export type { SignificantFinancingKey };

/** The page's text function: its own keys, else the shared label. */
export const significantFinancingPageText = (language: Language): SignificantFinancingText =>
  pageText({ zh: significantFinancingZh, en: significantFinancingEn }, language);
