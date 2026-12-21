// FAMA-62 (D1240): the non-monetary asset exchange page's Chinese text and its text function; the
// English text is nonmonetary-exchange-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import {
  type NonmonetaryExchangeKey,
  nonmonetaryExchangeEn,
} from "./nonmonetary-exchange-labels-en.ts";

export const nonmonetaryExchangeZh = {
  "ne.title": "非货币性资产交换",
  "ne.results": "计算结果",
  "ne.description":
    "一项固定资产或无形资产换入一项资产，可有补价（CAS 7，2019 年修订）：并排显示补价比例、以公允价值和以账面价值为基础的换入资产成本与损益，每个数字都可以手算复核。",
  "ne.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "ne.privacy":
    "发送给 AI：发送你选的计量基础，填的换出资产账面价值与公允价值、补价方向与金额、相关税费，以及本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "ne.teachingTitle": "教学提示",
  "ne.teachingSummary":
    "以公允价值为基础时，相当于先按公允价值卖出换出资产，公允价值与账面价值的差额确认为资产处置损益；以账面价值为基础时不确认损益，换入资产成本延续原账面价值。支付的补价加入成本，收到的补价从成本中减去。",
  "ne.inputs": "输入",
  "ne.assume.scope":
    "一项换出资产换一项换入资产，只有一个交易对方；换出的是固定资产或无形资产，差额计入资产处置损益。换出存货、长期股权投资与多项资产交换不在本页。",
  "ne.assume.basis":
    "选“否”表示交换不具有商业实质或公允价值不能可靠计量；本页仍用输入的公允价值判断补价比例。",
  "ne.assume.ratio": "补价比例按基点向下截取显示；是否低于 25% 按精确金额判断，不看显示值。",
  "ne.assume.disposal":
    "固定资产换出时，实务中经“固定资产清理”过渡；本页把它合并为一行“贷 换出资产（账面价值）”。",
  "ne.assume.vat": "不考虑增值税。",
  "ne.basis": "具有商业实质且公允价值能够可靠计量",
  "ne.basis.yes": "是",
  "ne.basis.no": "否",
  "ne.direction": "补价方向",
  "ne.direction.none": "无补价",
  "ne.direction.paid": "支付补价",
  "ne.direction.received": "收到补价",
  "ne.carryingAmount": "换出资产账面价值 C",
  "ne.fairValue": "换出资产公允价值 F",
  "ne.boot.paid": "支付的补价 P",
  "ne.boot.received": "收到的补价 R",
  "ne.fees": "相关税费 T",
  "ne.sample": "载入教学样例 FA-31",
  "ne.explain": "解读非货币性资产交换",
  "ne.pending": "正在解读。",
  "ne.fixFields": "先修正输入",
  "ne.outOfScope": "不在本页范围，先修改输入",
  "ne.incomplete": "填完全部输入即显示结果。",
  "ne.stale": "输入已更改，请重新解读",
  "ne.issue.required": "请填写。",
  "ne.issue.invalid": "请输入数字，最多 2 位小数、20 个字符。",
  "ne.issue.range": "须在 {min} 到 {max} 之间。",
  "ne.rule.boot_ratio_at_least_25": "补价比例不低于 25%，不属于非货币性资产交换，不在本页范围",
  "ne.rule.carrying_cost_not_positive": "按账面价值计量的换入资产成本不为正，不在本页范围",
  "ne.measure": "换入资产成本与损益",
  "ne.item": "项目",
  "ne.column.fairValue": "公允价值基础",
  "ne.column.carryingAmount": "账面价值基础",
  "ne.chosen": "本例",
  "ne.compared": "对照",
  "ne.cost": "换入资产成本",
  "ne.gain": "换出资产损益（正为收益）",
  "ne.notApplicable": "不适用",
  "ne.loss": "（损失）",
  "ne.entries": "分录预览",
  "ne.side": "借贷",
  "ne.account": "科目",
  "ne.amount": "金额",
  "ne.debit": "借",
  "ne.credit": "贷",
  "ne.total": "合计",
  "ne.account.assetReceived": "换入资产",
  "ne.account.bankBootReceived": "银行存款（收到补价）",
  "ne.account.assetGivenUp": "换出资产（账面价值）",
  "ne.account.bankBootPaid": "银行存款（支付补价）",
  "ne.account.bankFees": "银行存款（相关税费）",
  "ne.account.disposalGainLoss": "资产处置损益",
  "ne.previewOnly": "分录只是预览，不生成凭证。",
} as const satisfies Record<NonmonetaryExchangeKey, string>;

export type NonmonetaryExchangeText = PageText<NonmonetaryExchangeKey>;
export type { NonmonetaryExchangeKey };

/** The page's text function: its own keys, else the shared label. */
export const nonmonetaryExchangePageText = (language: Language): NonmonetaryExchangeText =>
  pageText({ zh: nonmonetaryExchangeZh, en: nonmonetaryExchangeEn }, language);
