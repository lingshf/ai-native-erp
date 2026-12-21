// FAMA-55 (D1192): the asset group impairment page's Chinese text and its text function; the
// English text is asset-group-impairment-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import {
  type AssetGroupImpairmentKey,
  assetGroupImpairmentEn,
} from "./asset-group-impairment-labels-en.ts";

export const assetGroupImpairmentZh = {
  "agi.title": "资产组减值",
  "agi.results": "计算结果",
  "agi.description":
    "一个资产组连同分摊至它的商誉，在某一资产负债表日做一次减值测试：减值先冲商誉，再按账面价值比例分摊到各项资产，每项抵减额不超过其账面价值高出下限的部分，每个数字都可以手算复核。",
  "agi.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "agi.privacy":
    "发送给 AI：发送你填的商誉、资产组净额与现值、各项资产的账面价值与净额和本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "agi.teachingTitle": "教学提示",
  "agi.teachingSummary":
    "某项资产按比例应摊额会让它跌破下限时，它只承担可承担额，超出部分按其余资产账面价值比例逐轮再分摊；各项资产都没有可分摊空间后，余额不确认，资产组减值后仍高于可收回金额。",
  "agi.inputs": "输入",
  "agi.assume.twoStep": "本页在同一资产组、同一可收回金额与下限口径下合并计算两步，结果相同。",
  "agi.assume.annual":
    "商誉每年至少做一次减值测试，不以减值迹象为前提（第四条）；只有不含商誉的资产组存在减值迹象时，才要求先测不含商誉的资产组（第二十五条）。",
  "agi.assume.floor":
    "单项资产的下限取其公允价值减处置费用后的净额（留空 = 无法可靠确定）与 0 的较高者；单项资产的未来现金流量现值本页不输入。",
  "agi.assume.valueInUse": "资产组的未来现金流量现值直接输入，本页不折现。",
  "agi.goodwill": "分摊至本资产组的商誉 G",
  "agi.groupNetFairValue": "资产组公允价值减处置费用后的净额（可留空）",
  "agi.valueInUse": "资产组预计未来现金流量的现值",
  "agi.count": "资产项数 k",
  "agi.carrying": "资产 {n} 账面价值",
  "agi.netFairValue": "资产 {n} 公允价值减处置费用后的净额（可留空）",
  "agi.sample": "载入教学样例 FA-28",
  "agi.explain": "解读资产组减值",
  "agi.pending": "正在解读。",
  "agi.fixFields": "先修正输入",
  "agi.incomplete": "填完全部输入即显示结果。",
  "agi.stale": "输入已更改，请重新解读",
  "agi.issue.required": "请填写账面价值。",
  "agi.issue.whole": "请输入整数。",
  "agi.issue.amount": "请输入数字，最多 2 位小数。",
  "agi.issue.range": "须在 {min} 到 {max} 之间。",
  "agi.recoverable": "可收回金额",
  "agi.basis.fairValue": "（取净额）",
  "agi.basis.valueInUse": "（取现值）",
  "agi.basis.equal": "（两者相等）",
  "agi.basis.valueInUseOnly": "（仅有现值）",
  "agi.groupCarrying": "资产组账面价值",
  "agi.loss": "分摊前差额",
  "agi.goodwillLoss": "商誉减值",
  "agi.assetLossTotal": "资产减值合计",
  "agi.unallocated": "未分摊额（不确认）",
  "agi.recognised": "已确认减值合计",
  "agi.allocation": "各项资产分摊",
  "agi.asset": "资产",
  "agi.assetN": "资产 {n}",
  "agi.carryingCol": "账面价值",
  "agi.floor": "下限",
  "agi.assetLoss": "减值损失",
  "agi.after": "减值后账面价值",
  "agi.limit": "到限",
  "agi.capped": "到限",
  "agi.noRoom": "到限：下限不低于账面价值，不承担",
} as const satisfies Record<AssetGroupImpairmentKey, string>;

export type AssetGroupImpairmentText = PageText<AssetGroupImpairmentKey>;
export type { AssetGroupImpairmentKey };

/** The page's text function: its own keys, else the shared label. */
export const assetGroupImpairmentText = (language: Language): AssetGroupImpairmentText =>
  pageText({ zh: assetGroupImpairmentZh, en: assetGroupImpairmentEn }, language);
