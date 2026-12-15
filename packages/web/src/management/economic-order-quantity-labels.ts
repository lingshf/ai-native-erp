// FAMA-49 (D1142): the economic order quantity page's Chinese text and its text function; the
// English text is economic-order-quantity-labels-en.ts, beside it so each file stays short.
import type { Language } from "../ui/labels.ts";
import { type EoqKey, economicOrderQuantityEn } from "./economic-order-quantity-labels-en.ts";
import { type PageText, pageText } from "./page-text.ts";

export const economicOrderQuantityZh = {
  "eoq.title": "经济订货量与再订货点",
  "eoq.description":
    "按年需求、每次订货成本和单位年储存成本求年总成本最小的整数订货批量，再由交货期与安全库存求再订货点；也可以输入自定批量，看它每年多花多少。每个数字都可以手算复核。",
  "eoq.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "eoq.privacy":
    "发送给 AI：发送你填的需求、订货与储存成本、交货期、安全库存与自定批量和本页计算结果。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  "eoq.teachingTitle": "教学提示",
  "eoq.teachingSummary":
    "批量越大，订货次数越少、订货成本越低，但平均库存越多、储存成本越高；经济订货量是两者之和最小的批量。安全库存全年平均持有，只增加储存成本，不改变经济订货量；它和交货期内的需求一起决定什么时候再订货。",
  "eoq.assumptions":
    "假定：需求全年均匀、订货瞬时到货、不允许缺货、没有数量折扣；安全库存全年平均持有。",
  "eoq.inputs": "输入",
  "eoq.group.costs": "需求与成本",
  "eoq.group.lead": "交货与安全库存",
  "eoq.group.custom": "自定批量（可空）",
  "eoq.field.demand": "年需求量（件）",
  "eoq.field.orderCost": "每次订货成本（元）",
  "eoq.field.holdingCost": "单位年储存成本（元）",
  "eoq.field.workingDays": "年工作日（天）",
  "eoq.field.leadDays": "交货期（天）",
  "eoq.field.safetyStock": "安全库存（件）",
  "eoq.field.customQuantity": "自定批量（件）",
  "eoq.sample": "载入教学样例 MA-20",
  "eoq.issue.required": "请填写。",
  "eoq.issue.invalid": "请输入数字；数量为整数，金额最多 2 位小数。",
  "eoq.issue.too_large": "不能超过 999,999,999。",
  "eoq.issue.too_large.cost": "不能超过 999,999,999.99。",
  "eoq.issue.out_of_range.count": "须在 1 到 999,999,999 之间。",
  "eoq.issue.out_of_range.cost": "须在 0.01 到 999,999,999.99 之间。",
  "eoq.issue.out_of_range.workingDays": "须在 1 到 366 之间。",
  "eoq.issue.out_of_range.leadDays": "须在 0 到年工作日之间。",
  "eoq.issue.out_of_range.safetyStock": "须在 0 到 999,999,999 之间。",
  "eoq.results": "经济订货量",
  "eoq.explain": "解读经济订货量",
  "eoq.incomplete": "填完全部输入即显示结果。",
  "eoq.fixFields": "先修正输入",
  "eoq.pending": "正在解读。",
  "eoq.stale": "输入已更改，请重新解读",
  "eoq.star": "Q* = √(2DK/H) ≈ {star}（只作说明）",
  "eoq.candidates": "比较的整数批量",
  "eoq.quantity": "经济订货量 Q（件）",
  "eoq.orders": "年订货次数",
  "eoq.note.neighbours": "Q* 不是整数，比较相邻两个整数批量的总成本后取 Q。",
  "eoq.note.tie": "两个相邻批量总成本相等，取较小的 Q。",
  "eoq.note.belowOne": "按公式不足 1 件，按 1 件订货。",
  "eoq.costs": "年成本",
  "eoq.column.item": "项目",
  "eoq.column.eoq": "经济订货量 {q} 件",
  "eoq.column.custom": "自定批量 {q} 件",
  "eoq.row.orderingCost": "订货成本",
  "eoq.row.holdingCost": "储存成本",
  "eoq.row.safetyStockCost": "安全库存成本",
  "eoq.row.total": "合计",
  "eoq.row.extra": "多花",
  "eoq.rounding": "订货与储存成本分别舍入，合计按精确值舍入，可能相差 0.01。",
  "eoq.note.balanced": "在经济订货量处，订货成本恰好等于储存成本。",
  "eoq.note.safety": "安全库存每年增加储存成本 {cost} 元，但不改变经济订货量。",
  "eoq.note.more": "自定批量 {q} 件每年多花 {extra} 元。",
  "eoq.note.same": "自定批量与经济订货量的年成本相同（到分）。",
  "eoq.reorder": "再订货点",
  "eoq.leadDemand": "交货期需求 D × L ÷ W（件）",
  "eoq.reorderPoint": "再订货点（件）",
  "eoq.note.roundedUp": "交货期需求不是整数，再订货点向上取整。",
} as const satisfies Record<EoqKey, string>;

export type EoqText = PageText<EoqKey>;
export type { EoqKey };

/** The page's text function: its own keys, else the shared label. */
export const economicOrderQuantityText = (language: Language): EoqText =>
  pageText({ zh: economicOrderQuantityZh, en: economicOrderQuantityEn }, language);
