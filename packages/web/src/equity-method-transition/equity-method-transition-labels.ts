// FAMA-86 (D1331): the equity-method-transition page's Chinese text and its text function; the
// English text is equity-method-transition-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import {
  type EquityMethodTransitionKey,
  equityMethodTransitionEn,
} from "./equity-method-transition-labels-en.ts";

export const equityMethodTransitionZh = {
  "emt.title": "成本法转为权益法",
  "emt.description":
    "处置部分股权后丧失控制、剩余仍有重大影响时，计算处置损益、剩余投资成本与公允价值份额的比较、追溯调整后的账面价值与本年投资收益；每个数字都可以手算复核。",
  "emt.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "emt.privacy":
    "发送给 AI：发送原投资成本与持股比例、取得日可辨认净资产公允价值、处置比例与价款、被投资单位的净利润、股利与其他综合收益变动、盈余公积提取比例，以及本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "emt.teachingTitle": "教学提示",
  "emt.teachingSummary":
    "个别报表中剩余股权改按权益法，视同自取得日起一直按权益法核算：成本低于公允价值份额的差额与以前年度的份额计入留存收益，本年的份额计入投资收益，其他综合收益的份额计入其他综合收益。",
  "emt.inputs": "输入",
  "emt.group.original": "原投资",
  "emt.group.disposal": "本次处置",
  "emt.group.investee": "被投资单位自取得日起的变动",
  "emt.group.retained": "留存收益",
  "emt.originalCost": "原投资成本",
  "emt.originalPercent": "原持股比例（%）",
  "emt.acquisitionFairNetAssets": "取得日可辨认净资产公允价值",
  "emt.disposedPercent": "处置的持股比例（%）",
  "emt.disposalProceeds": "处置价款",
  "emt.priorProfit": "以前年度净利润（亏损为负）",
  "emt.priorDividends": "以前年度宣告的现金股利",
  "emt.currentProfit": "本年处置前净利润（亏损为负）",
  "emt.ociChange": "其他综合收益累计变动（减少为负）",
  "emt.reserveRate": "盈余公积提取比例（%）",
  "emt.sample": "载入教学样例 FA-42",
  "emt.explain": "解读成本法转为权益法",
  "emt.pending": "正在解读。",
  "emt.outOfScope": "不在本页范围，先修改输入",
  "emt.fixField": "先修正“{field}”。",
  "emt.missingField": "还缺“{field}”，填完全部输入即显示结果。",
  "emt.stale": "输入已更改，请重新解读",
  "emt.issue.required": "请填写。",
  "emt.issue.invalid": "请输入数字，最多 2 位小数、20 个字符。",
  "emt.issue.range": "须在 {min} 到 {max} 之间。",
  "emt.rule.remaining_still_control":
    "剩余持股比例超过 50% 时仍有控制，继续按成本法核算，不在本页范围，先修改输入",
  "emt.rule.remaining_below_influence":
    "剩余持股比例低于 20%（含全部处置）时按金融工具核算，不在本页范围，先修改输入",
  "emt.rule.excess_loss": "追溯调整后的账面价值为负，超额亏损的处理不在本页范围，先修改输入",
  "emt.results": "计算结果",
  "emt.item": "项目",
  "emt.amount": "金额",
  "emt.disposal": "处置部分",
  "emt.initialCost": "初始投资成本的比较",
  "emt.adjusted": "追溯调整后的账面价值",
  "emt.earnings": "留存收益与本年投资收益",
  "emt.row.disposalProceeds": "处置价款",
  "emt.row.lessCarryingAmountSold": "减：处置部分的账面价值",
  "emt.row.disposalGain": "处置损益（损失为负）",
  "emt.row.originalCost": "原投资成本",
  "emt.row.remainingCost": "剩余投资成本",
  "emt.row.retainedFairShare": "剩余比例享有的取得日可辨认净资产公允价值份额",
  "emt.row.costLessShare": "成本与份额的差额（商誉为正）",
  "emt.row.costAdjustment": "调整投资成本（计入留存收益）",
  "emt.row.addCostAdjustment": "加：调整投资成本",
  "emt.row.addPriorShare": "加：以前年度净损益扣除现金股利的份额（计入留存收益）",
  "emt.row.addCurrentShareToIncome": "加：本年处置前净损益的份额（计入投资收益）",
  "emt.row.addOciShare": "加：其他综合收益的份额（计入其他综合收益）",
  "emt.row.adjustedCarryingAmount": "追溯调整后的账面价值",
  "emt.row.retainedEarningsAdjustment": "调整留存收益合计",
  "emt.row.surplusReserve": "其中：盈余公积",
  "emt.row.undistributedProfit": "其中：未分配利润",
  "emt.row.addCurrentShare": "加：本年处置前净损益的份额",
  "emt.row.investmentIncome": "本年投资收益合计",
  "emt.scope": "本页口径：",
  "emt.scope.when":
    "母公司原持有被投资单位 50% 以上股权、按成本法核算。本期处置部分股权后丧失控制，剩余股权对被投资单位仍有重大影响或共同控制（本页按剩余持股比例 20%–50% 判断，不判断实质），个别财务报表中剩余股权改按权益法核算。",
  "emt.scope.disposal":
    "处置部分：处置部分的账面价值 = 原投资成本 × 处置比例 ÷ 原持股比例，按分四舍五入；处置损益 = 处置价款 − 处置部分的账面价值，计入投资收益。",
  "emt.scope.initialCost":
    "初始投资成本的比较：剩余投资成本 = 原投资成本 − 处置部分的账面价值。与“剩余比例 × 原取得日被投资单位可辨认净资产公允价值”比较：成本高于份额，差额为商誉，不调整；成本低于份额，差额调增投资成本，同时调整留存收益（以前年度取得，不计入当期营业外收入）。",
  "emt.scope.retrospective":
    "追溯调整：取得日至处置日被投资单位的变动按剩余比例调整：以前年度的净损益扣除以前年度宣告的现金股利，调整留存收益；本年初至处置日的净损益，计入投资收益；其他综合收益的累计变动，计入其他综合收益。",
  "emt.scope.assumptions":
    "取得日被投资单位可辨认资产、负债的公允价值等于账面价值，不调整净利润；没有内部交易、减值和其他所有者权益变动；本年处置前未宣告现金股利。",
  "emt.scope.retainedEarnings":
    "调整留存收益按盈余公积提取比例拆为盈余公积与未分配利润（负数同样按比例拆分）。各份额分别按分四舍五入（半分远离零）。",
  "emt.scope.left":
    "不涉及合并财务报表（剩余股权按公允价值重新计量）、剩余股权低于重大影响（转为金融资产）、增资由权益法转为成本法、所得税影响和超额亏损。",
} as const satisfies Record<EquityMethodTransitionKey, string>;

export type EquityMethodTransitionText = PageText<EquityMethodTransitionKey>;
export type { EquityMethodTransitionKey };

/** The page's text function: its own keys, else the shared label. */
export const equityMethodTransitionPageText = (language: Language): EquityMethodTransitionText =>
  pageText({ zh: equityMethodTransitionZh, en: equityMethodTransitionEn }, language);
