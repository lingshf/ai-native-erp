// FAMA-29 (D1031): the job-costing page's Chinese text and its text function; the English text is
// job-costing-labels-en.ts, beside it so each file stays within 250 lines.
import type { Language } from "../ui/labels.ts";
import { type PageText, pageText } from "./page-text.ts";
import { type JobCostingKey, jobCostingEn } from "./job-costing-labels-en.ts";

export const jobCostingZh = {
  "jobCosting.title": "分批法",
  "jobCosting.description":
    "分批法按订单（批次）归集成本：直接材料与直接人工直接计入，制造费用按年初预定的分配率分配；期末实际制造费用与已分配数的差额（少分配或多分配）结转到销售成本。",
  "jobCosting.noJournal": "只在浏览器里计算，不读公司账簿，不生成凭证。",
  "jobCosting.teachingTitle": "教学提示",
  "jobCosting.teaching":
    "分配率在年初就定好，订单一完工就能算出成本；实际制造费用要到期末才知道，所以会有差额。",
  "jobCosting.inputs": "输入",
  "jobCosting.assumptionsTitle": "假设：",
  "jobCosting.assumption.rate": "单一工厂预定分配率，分配基础为直接人工工时。",
  "jobCosting.assumption.opening": "期初没有在产品与产成品。",
  "jobCosting.assumption.simple":
    "多分配或少分配的差额全部转入销售成本（简化法；按比例分摊不在范围）。",
  "jobCosting.assumption.status":
    "订单状态三选一：已售（进入销售成本）、完工未售（产成品）、在产（在产品）。",
  "jobCosting.block.rate": "预定分配率",
  "jobCosting.field.budgetedOverhead": "预计全年制造费用",
  "jobCosting.field.budgetedLabourHours": "预计全年直接人工工时",
  "jobCosting.field.actualOverhead": "本期实际制造费用",
  "jobCosting.rate": "分配率 {rate} 元 / 工时",
  "jobCosting.rateNote": "按精确值计算，此处显示 4 位小数。",
  "jobCosting.rateWaiting": "填好预计全年制造费用和预计全年直接人工工时，即显示分配率。",
  "jobCosting.jobsTable": "订单",
  "jobCosting.column.job": "订单",
  "jobCosting.column.status": "状态",
  "jobCosting.column.units": "数量",
  "jobCosting.column.directMaterials": "直接材料",
  "jobCosting.column.directLabour": "直接人工",
  "jobCosting.column.labourHours": "工时",
  "jobCosting.column.appliedOverhead": "已分配制造费用",
  "jobCosting.column.totalCost": "订单成本",
  "jobCosting.column.unitCost": "单位成本",
  "jobCosting.column.actions": "操作",
  "jobCosting.jobN": "订单 J{row}",
  "jobCosting.fieldOf": "{row}：{field}",
  "jobCosting.addRow": "加一张订单",
  "jobCosting.remove": "删除",
  "jobCosting.removeRow": "删除{row}",
  "jobCosting.maxRows": "最多 5 张订单。",
  "jobCosting.chooseStatus": "选择状态",
  "jobCosting.status.sold": "已售",
  "jobCosting.status.finished": "完工未售",
  "jobCosting.status.inProcess": "在产",
  "jobCosting.sample": "填入教学样例 MA-15",
  "jobCosting.issue.invalid_decimal": "请输入数字，最多 2 位小数。",
  "jobCosting.issue.invalid_integer": "请输入整数。",
  "jobCosting.issue.too_large": "不能超过 {limit}。",
  "jobCosting.issue.too_small": "不能为负数。",
  "jobCosting.issue.too_small_hours": "至少 0.01。",
  "jobCosting.issue.too_small_units": "至少 1。",
  "jobCosting.issue.unknown_status": "请从列表中选择状态。",
  "jobCosting.issue.jobs_out_of_range": "至少保留一张订单。",
  "jobCosting.incomplete": "填完全部输入即显示结果。",
  "jobCosting.explain": "解读这组订单成本",
  "jobCosting.explainBlocked": "AI 只解读完整的结果。",
  "jobCosting.results": "结果",
  "jobCosting.costTable": "分批成本单",
  "jobCosting.totals": "合计",
  "jobCosting.notApplicable": "—",
  "jobCosting.inProcessUnit": "在产，尚无单位成本",
  "jobCosting.exactNote":
    "已分配制造费用 = 工时 × 分配率，按精确分配率计算，逐单舍入到分，不用显示的 4 位分配率相乘。",
  "jobCosting.flowTable": "成本去向",
  "jobCosting.column.balance": "余额",
  "jobCosting.column.amount": "金额",
  "jobCosting.flow.workInProcess": "在产品",
  "jobCosting.flow.finishedGoods": "产成品",
  "jobCosting.flow.costOfGoodsSold": "销售成本（调整前）",
  "jobCosting.flowSum": "三项之和 = 订单成本合计 {total}。",
  "jobCosting.differenceTitle": "制造费用差额",
  "jobCosting.effect.under": "少分配",
  "jobCosting.effect.over": "多分配",
  "jobCosting.effect.zero": "无差额",
  "jobCosting.difference.under":
    "实际 {actual} − 已分配 {applied} = 少分配 {amount} → 转入销售成本 → 调整后销售成本 {adjusted}",
  "jobCosting.difference.over":
    "实际 {actual} − 已分配 {applied} = 多分配 {amount} → 冲减销售成本 → 调整后销售成本 {adjusted}",
  "jobCosting.difference.zero":
    "实际 {actual} = 已分配 {applied}：无差额 → 销售成本不调整，仍为 {adjusted}",
  "jobCosting.compareTable": "分批法与分步法",
  "jobCosting.compare.aspect": "对照项",
  "jobCosting.compare.jobOrder": "分批法",
  "jobCosting.compare.process": "分步法（MA-8）",
  "jobCosting.compare.object": "成本对象",
  "jobCosting.compare.object.jobOrder": "订单（批次）",
  "jobCosting.compare.object.process": "生产步骤",
  "jobCosting.compare.industry": "典型行业",
  "jobCosting.compare.industry.jobOrder": "定制、项目",
  "jobCosting.compare.industry.process": "大量连续生产",
  "jobCosting.compare.wip": "在产品处理",
  "jobCosting.compare.wip.jobOrder": "在产订单成本全额留在在产品",
  "jobCosting.compare.wip.process": "按约当产量在完工与在产品之间分配",
  "jobCosting.principlesTitle": "会计原理",
  "jobCosting.principlesRate":
    "预定分配率用年初预计数：订单完工即可定价，也平滑了制造费用的季节波动。",
  "jobCosting.principlesSheet":
    "每张订单一张分批成本单：直接材料与直接人工直接计入，制造费用按工时 × 分配率分配。",
  "jobCosting.principlesDifference":
    "实际制造费用高于已分配数为少分配，低于为多分配。简化法把差额全部转入销售成本；按比例分摊则分摊到在产品、产成品与销售成本。",
  "jobCosting.principlesCompare":
    "与 MA-8 分步法对照：成本对象是订单而不是生产步骤；在产订单的成本全额留在在产品，而不是按约当产量分配。",
} as const satisfies Record<JobCostingKey, string>;

export type JobCostingText = PageText<JobCostingKey>;
export type { JobCostingKey };

/** The page's text function: its own keys, else the shared label. */
export const jobCostingText = (language: Language): JobCostingText =>
  pageText({ zh: jobCostingZh, en: jobCostingEn }, language);
