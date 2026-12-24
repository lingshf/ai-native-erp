// FAMA-95 (D1353): the gradual supply page's Chinese text and its text function; the English text
// is gradual-supply-labels-en.ts, beside it.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { type GradualSupplyKey, gradualSupplyEn } from "./gradual-supply-labels-en.ts";

export const gradualSupplyZh = {
  "gs.title": "陆续供应与自制外购",
  "gs.description":
    "本页由年需要量、每日耗用量与储存变动成本率，按陆续供应模型求自制的经济批量，按基本模型求外购的经济订货量，再比较两个方案的购置成本与存货相关总成本之和。",
  "gs.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "gs.privacy":
    "发送给 AI：发送年需要量、每日耗用量、储存变动成本率，自制的生产准备成本、单位成本与日产量，外购的订货成本与单价，以及本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "gs.teachingTitle": "教学提示",
  "gs.inputs": "输入",
  "gs.assume.units": "年需要量为整数（件），其余最多 2 位小数，都不带符号。",
  "gs.demand": "需求",
  "gs.make": "自制（陆续供应）",
  "gs.buy": "外购（一次到货）",
  "gs.annualDemand": "年需要量（件）",
  "gs.dailyUsage": "每日耗用量",
  "gs.carryingRate": "储存变动成本率（%）",
  "gs.setupCost": "每次生产准备成本",
  "gs.makeUnitCost": "自制单位成本",
  "gs.dailyOutput": "日产量",
  "gs.orderCost": "每次订货成本",
  "gs.buyUnitPrice": "外购单价",
  "gs.sample": "载入教学样例 MA-44",
  "gs.explain": "解读陆续供应与自制外购",
  "gs.pending": "正在解读。",
  "gs.outOfScope": "不在本页范围，先修改输入",
  "gs.fixField": "先修正“{field}”。",
  "gs.missingField": "还缺“{field}”，填完全部输入即显示结果。",
  "gs.stale": "输入已更改，请重新解读",
  "gs.issue.required": "请填写。",
  "gs.issue.invalid": "请输入数字，最多 2 位小数、20 个字符。",
  "gs.issue.whole": "请输入整数，最多 20 个字符。",
  "gs.issue.range": "须在 {min} 到 {max} 之间。",
  "gs.rule.output_not_above_usage": "日产量须高于每日耗用量，超出本页范围，先修改输入",
  "gs.results": "计算结果",
  "gs.table": "自制与外购",
  "gs.col.item": "项目",
  "gs.col.make": "自制",
  "gs.col.buy": "外购",
  "gs.row.carryingCost": "单位储存变动成本",
  "gs.row.lot": "经济批量",
  "gs.row.deliveryDays": "每批送货天数",
  "gs.row.peakStock": "最高库存",
  "gs.row.averageStock": "平均库存",
  "gs.row.lotsPerYear": "年批次",
  "gs.row.inventoryCost": "存货相关总成本",
  "gs.row.acquisitionCost": "加：购置成本",
  "gs.row.totalCost": "总成本",
  "gs.none": "—",
  "gs.rounding":
    "各值由精确值分别舍入；单位储存变动成本很小时可能显示 0.00；判断都按精确值，两列总成本显示相同时仍可能有高低。",
  "gs.simplified": "教学简化：",
  "gs.simplified.supply":
    "自制时每批边生产边耗用，日产量 p 须高于每日耗用量 d；外购时每批一次到货（d/p 取 0）；",
  "gs.simplified.carrying": "单位储存变动成本 Kc = 单位成本（或单价）× 储存变动成本率；",
  "gs.simplified.lot": "经济批量 Q = √(2KD ÷ (Kc(1 − d/p)))，K 为每次生产准备成本或订货成本；",
  "gs.simplified.stock":
    "最高库存 = Q(1 − d/p)，平均库存为其一半；每批送货天数 = Q ÷ p；年批次 = D ÷ Q；",
  "gs.simplified.cost":
    "存货相关总成本 = √(2KDKc(1 − d/p))；总成本 = 购置成本（D × 单位成本或单价）+ 存货相关总成本；",
  "gs.simplified.demand": "需求均匀且确定，不考虑数量折扣、缺货与保险储备；批量不取整；",
  "gs.simplified.exact": "各值由精确值分别舍入一次，判断都按精确值。",
} as const satisfies Record<GradualSupplyKey, string>;

export type GradualSupplyText = PageText<GradualSupplyKey>;
export type { GradualSupplyKey };

/** The page's text function: its own keys, else the shared label. */
export const gradualSupplyPageText = (language: Language): GradualSupplyText =>
  pageText({ zh: gradualSupplyZh, en: gradualSupplyEn }, language);
