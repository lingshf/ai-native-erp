// FAMA-25 (D994): the profit-appropriation page's Chinese text and its text function; the English
// text is profit-appropriation-labels-en.ts, beside it so each file stays within 250 lines.
import type { Language } from "../ui/labels.ts";
import { type PageText, pageText } from "../management/page-text.ts";
import {
  type ProfitAppropriationKey,
  profitAppropriationEn,
} from "./profit-appropriation-labels-en.ts";

export const profitAppropriationZh = {
  "appropriation.title": "利润分配与留存收益",
  "appropriation.description":
    "本年利润先弥补以前年度亏损，再提取盈余公积，剩余部分可向投资者分配。",
  "appropriation.noJournal": "本页只计算，不读公司账簿，也不生成凭证。",
  "appropriation.teachingTitle": "教学提示",
  "appropriation.teaching":
    "顺序：弥补亏损 → 法定盈余公积 → 任意盈余公积 → 向投资者分配；余下的留在企业。",
  "appropriation.inputs": "输入",
  "appropriation.assumptions":
    "假设：用税前利润弥补亏损的年限与税务处理、用盈余公积弥补亏损、转增资本与股票股利不在本页；“应付股利”是本年宣告的现金股利。",
  "appropriation.ratesNote":
    "比例都是用户输入。中国公司法的 10% 提取比例与注册资本 50% 上限只作预填参考；美国准则没有法定公积。",
  "appropriation.block.profit": "利润",
  "appropriation.block.reserves": "盈余公积",
  "appropriation.field.openingRetained": "期初未分配利润（亏损为负）",
  "appropriation.field.netProfit": "本年净利润（亏损为负）",
  "appropriation.field.dividends": "本年宣告的现金股利",
  "appropriation.field.statutoryRate": "法定盈余公积提取比例（%）",
  "appropriation.field.statutoryCapRatio": "法定盈余公积累计上限（占注册资本 %）",
  "appropriation.field.statutoryReserveBalance": "法定盈余公积期初余额",
  "appropriation.field.registeredCapital": "注册资本",
  "appropriation.field.discretionaryRate": "任意盈余公积提取比例（%）",
  "appropriation.hint.openingRetained": "年初“利润分配—未分配利润”的余额",
  "appropriation.hint.netProfit": "税后利润，从“本年利润”结转",
  "appropriation.hint.dividends": "本年分配中宣告、尚未支付",
  "appropriation.hint.statutoryRate": "按提取基数计提；中国公司法为 10%",
  "appropriation.hint.statutoryCapRatio": "累计达到该比例后可不再提取；中国为 50%",
  "appropriation.hint.statutoryReserveBalance": "以前年度已提取的法定盈余公积",
  "appropriation.hint.registeredCapital": "上限按它的比例计算",
  "appropriation.hint.discretionaryRate": "由股东会决定",
  "appropriation.sample": "载入教学样例 FA-10",
  "appropriation.issue.invalid_decimal": "请输入不小于 0、最多 2 位小数的数字。",
  "appropriation.issue.invalid_signed": "请输入最多 2 位小数的数字。",
  "appropriation.issue.invalid_percent": "请输入 0 到 100、最多 2 位小数的百分比。",
  "appropriation.issue.too_large": "超出上限（不超过 1,000,000,000,000）。",
  "appropriation.issue.too_large_percent": "不超过 100%。",
  "appropriation.issue.too_small": "低于下限（不低于 −1,000,000,000,000）。",
  "appropriation.issue.too_small_capital": "注册资本须大于 0。",
  "appropriation.issue.dividends_exceed_distributable": "应付股利超过可供投资者分配的利润。",
  "appropriation.incomplete": "填好全部八项，结果随即显示。",
  "appropriation.explain": "让 AI 解读这次利润分配",
  "appropriation.explainBlocked": "改正输入后才能让 AI 解读。",
  "appropriation.results": "逐步分配",
  "appropriation.stepsTable": "利润分配",
  "appropriation.column.item": "项目",
  "appropriation.column.amount": "金额",
  "appropriation.row.lossRecovered": "弥补以前年度亏损",
  "appropriation.row.lossRecoveredBasis": "本年利润先抵减以前年度亏损",
  "appropriation.row.appropriationBase": "提取基数",
  "appropriation.row.appropriationBaseBasis": "弥补亏损后余下的净利润",
  "appropriation.row.statutoryReserve": "法定盈余公积",
  "appropriation.row.statutoryReserveBasis": "基数 × 法定比例，不超过距上限的余量",
  "appropriation.row.discretionaryReserve": "任意盈余公积",
  "appropriation.row.discretionaryReserveBasis": "基数 × 任意比例，不超过法定提取后的余额",
  "appropriation.row.distributable": "可供分配利润",
  "appropriation.row.distributableBasis": "期初未分配利润 + 本年净利润",
  "appropriation.row.availableToInvestors": "可供投资者分配的利润",
  "appropriation.row.availableToInvestorsBasis": "可供分配利润 − 两项盈余公积",
  "appropriation.row.dividends": "向投资者分配",
  "appropriation.row.dividendsBasis": "本年宣告的现金股利",
  "appropriation.row.endingRetained": "期末未分配利润",
  "appropriation.row.endingRetainedBasis": "可供投资者分配 − 应付股利",
  "appropriation.flag.lossRecovered": "先弥补亏损",
  "appropriation.flag.capped": "已达上限：本年只能再提取 {room}",
  "appropriation.flag.limited": "受法定提取后余额限制",
  "appropriation.flag.unrecovered": "尚有未弥补的亏损，不是超额提取",
  "appropriation.flag.reachesCap": "本年提取后恰好达到累计上限；余额仍达上限时，以后可不再提取",
  "appropriation.entries": "分录预览",
  "appropriation.entriesTable": "会计分录（不记账）",
  "appropriation.column.entry": "分录",
  "appropriation.column.account": "科目",
  "appropriation.column.debit": "借方",
  "appropriation.column.credit": "贷方",
  "appropriation.entry.closeProfit": "结转本年利润",
  "appropriation.entry.statutoryReserve": "提取法定盈余公积",
  "appropriation.entry.discretionaryReserve": "提取任意盈余公积",
  "appropriation.entry.dividends": "宣告现金股利",
  "appropriation.entry.transferToUndistributed": "转入未分配利润",
  "appropriation.account.currentYearProfit": "本年利润",
  "appropriation.account.undistributedProfit": "利润分配—未分配利润",
  "appropriation.account.statutoryAppropriation": "利润分配—提取法定盈余公积",
  "appropriation.account.statutorySurplusReserve": "盈余公积—法定盈余公积",
  "appropriation.account.discretionaryAppropriation": "利润分配—提取任意盈余公积",
  "appropriation.account.discretionarySurplusReserve": "盈余公积—任意盈余公积",
  "appropriation.account.dividendAppropriation": "利润分配—应付现金股利",
  "appropriation.account.dividendsPayable": "应付股利",
  "appropriation.previewOnly": "仅为预览，不记账；金额为 0 的分录不列。",
  "appropriation.principlesTitle": "会计原理",
  "appropriation.principlesLoss": "弥补亏损在先：本年利润先抵减以前年度亏损，余额才是提取基数。",
  "appropriation.principlesReserves":
    "先提取法定盈余公积，累计达到上限后可不再提取；任意盈余公积从余下部分提取，两项合计不会超过基数。",
  "appropriation.principlesRetained":
    "未分配利润是向投资者分配后留在企业的部分。法定盈余公积由中国公司法规定；美国准则没有法定公积，企业只可自愿限定留存收益的用途。",
} as const satisfies Record<ProfitAppropriationKey, string>;

export type ProfitAppropriationText = PageText<ProfitAppropriationKey>;
export type { ProfitAppropriationKey };

/** The page's text function: its own keys, else the shared label. */
export const profitAppropriationText = (language: Language): ProfitAppropriationText =>
  pageText({ zh: profitAppropriationZh, en: profitAppropriationEn }, language);
