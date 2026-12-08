// FAMA-35 (D1068): the FVTPL vs FVOCI equity page's Chinese text and its text function; the English
// text is fair-value-investment-labels-en.ts, beside it so each file stays within 250 lines.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import {
  type FairValueInvestmentKey,
  fairValueInvestmentEn,
} from "./fair-value-investment-labels-en.ts";

export const fairValueInvestmentZh = {
  "fairValueInvestment.title": "交易性金融资产与 FVOCI 权益",
  "fairValueInvestment.description":
    "同一笔股票投资，两种分类的公允价值都一样，差别只在钱记到哪里：交易性金融资产的交易费用和公允价值变动都进当期损益；指定为 FVOCI 的权益工具，交易费用进成本、公允价值变动进其他综合收益，出售时累计额转入留存收益，永远不进损益。",
  "fairValueInvestment.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "fairValueInvestment.teachingTitle": "教学提示",
  "fairValueInvestment.teaching":
    "逐行对照两列：同一行是同一个问题的两种答案。两列损益之差恰好等于 FVOCI 计入留存收益的合计。",
  "fairValueInvestment.inputs": "输入",
  "fairValueInvestment.assumptionsTitle": "假设：",
  "fairValueInvestment.assumption.once":
    "一次买入、一次全部卖出；期间每期末按你给出的公允价值计量，本页不估值。",
  "fairValueInvestment.assumption.dividends":
    "现金股利只输入持有期间的合计，宣告与收到合并为一笔。",
  "fairValueInvestment.assumption.sale": "处置不计卖出费用。",
  "fairValueInvestment.assumption.fvtplDisposal":
    "交易性金融资产处置时，售价与账面价值之差计入投资收益，不再把累计公允价值变动损益转入投资收益（按现行准则）。",
  "fairValueInvestment.assumption.retainedEarnings":
    "留存收益不拆盈余公积与未分配利润（教学简化）。",
  "fairValueInvestment.assumption.scope": "不考虑所得税与减值（权益工具不计提减值）。",
  "fairValueInvestment.buyBlock": "买入",
  "fairValueInvestment.holdBlock": "持有",
  "fairValueInvestment.sellBlock": "出售",
  "fairValueInvestment.field.purchasePrice": "买价（不含交易费用）",
  "fairValueInvestment.field.transactionCosts": "交易费用",
  "fairValueInvestment.field.fairValue": "第 {period} 期期末公允价值",
  "fairValueInvestment.field.dividends": "持有期间现金股利合计",
  "fairValueInvestment.field.disposalPrice": "出售价款",
  "fairValueInvestment.addPeriod": "添加一期",
  "fairValueInvestment.removePeriod": "删除最后一期",
  "fairValueInvestment.noFairValues": "买入当期即出售，没有期末公允价值。",
  "fairValueInvestment.periodCount":
    "共 {count} 期期末公允价值（至多 {max} 期），第 {sale} 期出售。",
  "fairValueInvestment.sample": "填入教学样例 FA-17",
  "fairValueInvestment.issue.invalid_decimal": "请输入数字，最多 2 位小数。",
  "fairValueInvestment.issue.too_small": "不能小于 {min}。",
  "fairValueInvestment.issue.too_large": "不能超过 {max}。",
  "fairValueInvestment.issue.count_mismatch": "期末公允价值至多 {max} 期。",
  "fairValueInvestment.incomplete": "填完全部输入即显示结果。",
  "fairValueInvestment.fixFields": "有字段需要改正，见字段下方的提示。",
  "fairValueInvestment.explain": "解读这两种处理",
  "fairValueInvestment.explainBlocked": "AI 只解读完整、正确的输入。",
  "fairValueInvestment.results": "结果",
  "fairValueInvestment.fvtplTitle": "交易性金融资产（FVTPL）",
  "fairValueInvestment.fvociTitle": "指定为 FVOCI 的权益工具",
  "fairValueInvestment.stage.initial": "初始入账",
  "fairValueInvestment.stage.change": "公允价值变动及去向",
  "fairValueInvestment.stage.dividends": "股利",
  "fairValueInvestment.stage.disposal": "处置",
  "fairValueInvestment.stage.total": "合计",
  "fairValueInvestment.fvtpl.initialAmount": "初始入账金额（买价）",
  "fairValueInvestment.fvtpl.transactionCostExpense": "交易费用（计入投资收益，减少损益）",
  "fairValueInvestment.fvtpl.fairValueChangeTotal": "公允价值变动合计（计入损益）",
  "fairValueInvestment.fvtpl.dividendIncome": "现金股利（计入投资收益）",
  "fairValueInvestment.fvtpl.disposalGain": "处置收益（计入投资收益）",
  "fairValueInvestment.fvtpl.investmentIncomeTotal": "投资收益合计",
  "fairValueInvestment.fvtpl.profitOrLoss": "损益合计（交易性金融资产）",
  "fairValueInvestment.fvoci.initialAmount": "初始入账金额（买价 + 交易费用）",
  "fairValueInvestment.fvoci.ociTotal": "累计其他综合收益（计入其他综合收益）",
  "fairValueInvestment.fvoci.dividendIncome": "现金股利（计入投资收益）",
  "fairValueInvestment.fvoci.disposalDifference": "处置差额（计入留存收益）",
  "fairValueInvestment.fvoci.ociTransferred": "其他综合收益转入",
  "fairValueInvestment.fvoci.retainedEarnings": "计入留存收益合计",
  "fairValueInvestment.fvoci.profitOrLoss": "损益合计（FVOCI 权益）",
  "fairValueInvestment.difference": "两列损益之差",
  "fairValueInvestment.differenceNote":
    "两列之差 = FVOCI 转入留存收益的金额：钱一样多，只是一边进了损益，一边绕过损益进了留存收益。",
  "fairValueInvestment.scheduleTable": "各期末公允价值与变动",
  "fairValueInvestment.column.period": "期次",
  "fairValueInvestment.column.fairValue": "公允价值",
  "fairValueInvestment.column.fvtplChange": "FVTPL 本期变动（计入损益）",
  "fairValueInvestment.column.fvociChange": "FVOCI 本期变动（计入其他综合收益）",
  "fairValueInvestment.column.accumulatedOci": "FVOCI 累计其他综合收益",
  "fairValueInvestment.scheduleNote":
    "第 1 期两列相差的正是交易费用：FVOCI 把它放进了成本；之后各期两列变动相同。",
  "fairValueInvestment.journal": "分录预览",
  "fairValueInvestment.fvtplJournal": "交易性金融资产分录（不记账）",
  "fairValueInvestment.fvociJournal": "FVOCI 权益工具分录（不记账）",
  "fairValueInvestment.column.step": "步骤",
  "fairValueInvestment.column.account": "科目",
  "fairValueInvestment.column.debit": "借方",
  "fairValueInvestment.column.credit": "贷方",
  "fairValueInvestment.step.initialRecognition": "初始确认",
  "fairValueInvestment.step.firstFairValueChange": "第 1 期末公允价值变动",
  "fairValueInvestment.step.dividends": "现金股利",
  "fairValueInvestment.step.disposal": "出售",
  "fairValueInvestment.step.ociTransfer": "其他综合收益转入留存收益",
  "fairValueInvestment.account.tradingAssetCost": "交易性金融资产—成本",
  "fairValueInvestment.account.tradingAssetFairValueChange": "交易性金融资产—公允价值变动",
  "fairValueInvestment.account.fairValueChangeGain": "公允价值变动损益",
  "fairValueInvestment.account.investmentIncome": "投资收益",
  "fairValueInvestment.account.bank": "银行存款",
  "fairValueInvestment.account.fvociEquityCost": "其他权益工具投资—成本",
  "fairValueInvestment.account.fvociEquityFairValueChange": "其他权益工具投资—公允价值变动",
  "fairValueInvestment.account.otherComprehensiveIncome": "其他综合收益",
  "fairValueInvestment.account.retainedEarnings": "留存收益",
  "fairValueInvestment.previewOnly": "仅预览，不记账；金额为零的行与分录不列出。",
  "fairValueInvestment.otherPeriods": "其余各期分录同理，见上表。",
  "fairValueInvestment.principlesTitle": "会计原理",
  "fairValueInvestment.principlesDesignation":
    "FVOCI 权益是初始确认时不可撤销的指定：一旦指定，以后不能改回交易性金融资产。",
  "fairValueInvestment.principlesImpairment": "权益工具不计提减值：公允价值下跌只进其他综合收益。",
  "fairValueInvestment.principlesDebtContrast":
    "与 FIN-2 债务工具相反：其他债权投资出售时累计额转入投资收益，本页的权益工具转入留存收益。",
} as const satisfies Record<FairValueInvestmentKey, string>;

export type FairValueInvestmentText = PageText<FairValueInvestmentKey>;
export type { FairValueInvestmentKey };

/** The page's text function: its own keys, else the shared label. */
export const fairValueInvestmentText = (language: Language): FairValueInvestmentText =>
  pageText({ zh: fairValueInvestmentZh, en: fairValueInvestmentEn }, language);
