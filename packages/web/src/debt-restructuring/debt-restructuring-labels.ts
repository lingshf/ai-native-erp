// FAMA-59 (D1225): the debt restructuring page's Chinese text and its text function; the English
// text is debt-restructuring-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { type DebtRestructuringKey, debtRestructuringEn } from "./debt-restructuring-labels-en.ts";

export const debtRestructuringZh = {
  "dr.title": "债务重组",
  "dr.results": "计算结果",
  "dr.description":
    "一笔应收账款以库存商品清偿或债务转为股份（CAS 12，2019 年修订）：并排显示债权人的成本与投资收益、债务人的损益，每个数字都可以手算复核。",
  "dr.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "dr.privacy":
    "发送给 AI：发送你选的清偿方式，填的账面余额、坏账准备、债权公允价值、相关税费，库存商品账面价值或股数、面值、每股公允价值，以及本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "dr.teachingTitle": "教学提示",
  "dr.teachingSummary":
    "双方并不对称：债权人比较放弃债权的公允价值与账面价值（余额减坏账准备），债务人比较债务账面价值与存货账面价值或股份公允价值。坏账准备多提时，债权人反而确认收益。",
  "dr.inputs": "输入",
  "dr.assume.scope":
    "一笔应收账款以一种方式全部清偿；债权人取得的股份作为长期股权投资（对联营企业）核算。",
  "dr.assume.fairValues":
    "债权的公允价值 F 与股份的公允价值 N × S：实务中二者通常相等；本页分别输入，便于对比。",
  "dr.assume.vat": "不含增值税。",
  "dr.method": "清偿方式",
  "dr.method.asset": "以资产清偿",
  "dr.method.equity": "债务转为权益工具",
  "dr.claim": "债权",
  "dr.debtorGroup": "债务人",
  "dr.balance": "应收账款账面余额 B",
  "dr.allowance": "已计提坏账准备 A",
  "dr.fairValue": "放弃债权的公允价值 F",
  "dr.fees": "债权人支付的相关税费 T",
  "dr.inventoryCarrying": "债务人库存商品账面价值 K",
  "dr.shares": "转股股数 N",
  "dr.parValue": "每股面值 P",
  "dr.sharePrice": "每股公允价值 S",
  "dr.sample": "载入教学样例 FA-30",
  "dr.explain": "解读债务重组",
  "dr.pending": "正在解读。",
  "dr.fixFields": "先修正输入",
  "dr.incomplete": "填完全部输入即显示结果。",
  "dr.stale": "输入已更改，请重新解读",
  "dr.issue.required": "请填写。",
  "dr.issue.invalidAmount": "请输入数字，最多 2 位小数、20 个字符。",
  "dr.issue.invalidCount": "请输入整数，最多 20 个字符。",
  "dr.issue.range": "须在 {min} 到 {max} 之间。",
  "dr.issue.allowanceOverBalance": "坏账准备不能超过账面余额",
  "dr.issue.fairValueOverBalance": "债权公允价值不能超过账面余额",
  "dr.issue.premiumNegative": "每股公允价值低于面值，不在本页范围",
  "dr.creditor": "债权人",
  "dr.debtor": "债务人",
  "dr.item": "项目",
  "dr.amount": "金额",
  "dr.carrying": "放弃债权的账面价值（B − A）",
  "dr.cost": "受让资产或投资的成本（F + T）",
  "dr.creditorGain": "投资收益",
  "dr.debtorGain.asset": "其他收益—债务重组收益",
  "dr.debtorGain.equity": "投资收益",
  "dr.sharesFairValue": "股份公允价值（N × S）",
  "dr.shareCapital": "股本（N × P）",
  "dr.premium": "资本公积—股本溢价",
  "dr.loss": "（损失）",
  "dr.entries.creditor": "债权人分录预览",
  "dr.entries.debtor": "债务人分录预览",
  "dr.side": "借贷",
  "dr.account": "科目",
  "dr.debit": "借",
  "dr.credit": "贷",
  "dr.account.inventory": "库存商品",
  "dr.account.longTermEquityInvestment": "长期股权投资",
  "dr.account.badDebtAllowance": "坏账准备",
  "dr.account.investmentIncome": "投资收益",
  "dr.account.accountsReceivable": "应收账款",
  "dr.account.bankDeposits": "银行存款",
  "dr.account.accountsPayable": "应付账款",
  "dr.account.otherIncome": "其他收益—债务重组收益",
  "dr.account.shareCapital": "股本",
  "dr.account.sharePremium": "资本公积—股本溢价",
  "dr.previewOnly": "分录只是预览，不生成凭证。",
} as const satisfies Record<DebtRestructuringKey, string>;

export type DebtRestructuringText = PageText<DebtRestructuringKey>;
export type { DebtRestructuringKey };

/** The page's text function: its own keys, else the shared label. */
export const debtRestructuringPageText = (language: Language): DebtRestructuringText =>
  pageText({ zh: debtRestructuringZh, en: debtRestructuringEn }, language);
