// FAMA-17 (D937): the process costing page's text, downloaded with its lazy chunk. The entry adds
// only the navigation label `shell.processCosting`.
import { type PageText, pageText } from "./page-text.ts";
import type { Language } from "../ui/labels.ts";

export const processCostingEn = {
  "processCosting.title": "Process costing (equivalent units)",
  "processCosting.description":
    "Share one workshop's month of cost between the units completed and the work still in process, by the weighted-average and FIFO methods.",
  "processCosting.noJournal":
    "This page only calculates; it reads nothing from the books and creates no journal.",
  "processCosting.assumptions":
    "Assumes one production step; direct materials are added at the start; conversion cost (direct labor and overhead) is incurred evenly as work progresses.",
  "processCosting.teachingTitle": "Teaching note",
  "processCosting.teaching":
    "Equivalent units turn partly finished units into whole ones: 300 units half done count as 150 for conversion. Cost per equivalent unit = cost ÷ equivalent units, for materials and conversion separately.",
  "processCosting.inputs": "Inputs",
  "processCosting.sample": "Load teaching sample MA-8",
  "processCosting.block.opening": "Opening work in process",
  "processCosting.block.openingNote":
    "Units still in process at the start of the month and their cost so far.",
  "processCosting.block.production": "This month's production",
  "processCosting.block.productionNote":
    "Units put into production and completed this month; the ending units follow from them.",
  "processCosting.block.costs": "This month's costs",
  "processCosting.block.costsNote": "Costs added this month, before any is shared out.",
  "processCosting.field.openingUnits": "Opening units in process",
  "processCosting.field.openingCompletion": "Opening degree of completion (%)",
  "processCosting.field.openingMaterials": "Opening direct materials cost",
  "processCosting.field.openingConversion": "Opening conversion cost",
  "processCosting.field.unitsStarted": "Units started this month",
  "processCosting.field.unitsCompleted": "Units completed this month",
  "processCosting.field.endingCompletion": "Ending degree of completion (%)",
  "processCosting.field.currentMaterials": "Direct materials cost this month",
  "processCosting.field.currentConversion": "Conversion cost this month",
  "processCosting.endingUnits": "Ending units in process: {units}",
  "processCosting.issue.invalid_decimal": "Enter a number of at least 0 with the allowed decimals.",
  "processCosting.issue.too_large": "Too large for this field.",
  "processCosting.issue.completed_exceeds_available":
    "More units completed than were available (opening + started).",
  "processCosting.issue.opening_cost_without_units":
    "Opening cost needs opening units: enter the units or set the cost to 0.",
  "processCosting.issue.zero_equivalent_units":
    "The {cost} equivalent units are 0, so there is no cost per unit.",
  "processCosting.cost.materials": "materials",
  "processCosting.cost.conversion": "conversion",
  "processCosting.incomplete":
    "Fill in all nine fields; the comparison appears as soon as they are valid.",
  "processCosting.results": "Comparison of the two methods",
  "processCosting.column.item": "Item",
  "processCosting.column.weightedAverage": "Weighted average",
  "processCosting.column.fifo": "FIFO",
  "processCosting.column.difference": "Difference (weighted average − FIFO)",
  "processCosting.row.equivalentUnits": "Equivalent units (materials / conversion)",
  "processCosting.row.unitCost": "Cost per equivalent unit (materials / conversion / total)",
  "processCosting.row.unitCostBasis":
    "Weighted average includes the opening cost; FIFO uses this month's cost only.",
  "processCosting.row.completed": "Cost of units completed",
  "processCosting.row.averageUnitCost": "Average cost per unit completed",
  "processCosting.row.averageUnitCostBasis": "Cost of units completed ÷ units completed.",
  "processCosting.row.endingWip": "Ending work in process (materials + conversion)",
  "processCosting.fifoParts": "FIFO's three parts",
  "processCosting.part.openingCost": "Opening cost",
  "processCosting.part.toFinishOpening": "Conversion to finish the opening units",
  "processCosting.part.startedAndCompleted": "Started and completed this month",
  "processCosting.higher": "weighted average higher",
  "processCosting.lower": "weighted average lower",
  "processCosting.same": "the same",
  "processCosting.notApplicable.openingNotCompleted":
    "Not applicable: fewer units completed than were open at the start.",
  "processCosting.notApplicable.zeroEquivalentUnits":
    "Not applicable: FIFO's equivalent units are 0 (nothing started this month).",
  "processCosting.notApplicable.fifoNotApplicable": "Not applicable: FIFO does not apply.",
  "processCosting.notApplicable.noUnitsCompleted": "No units completed this month; not applicable",
  "processCosting.rounding": "Each figure is rounded; totals are calculated from unrounded values.",
  "processCosting.principlesTitle": "Accounting principles",
  "processCosting.principles":
    "The two methods differ in whether the opening work's cost is averaged together with this month's cost. Weighted average pools both and divides by all equivalent units; FIFO finishes the opening units first and divides only this month's cost by this month's equivalent units, so the cost per equivalent unit differs. The average cost per unit completed is another basis again: under FIFO it also carries the opening cost.",
  "processCosting.explain": "Ask AI to interpret this comparison",
  "processCosting.explainBlocked": "Correct the inputs to ask AI.",
} as const;

export const processCostingZh = {
  "processCosting.title": "分步法（约当产量）",
  "processCosting.description":
    "按加权平均法与先进先出法，把一个车间本月的成本分配到完工产品与月末在产品。",
  "processCosting.noJournal": "本页只计算，不读公司账簿，也不生成凭证。",
  "processCosting.assumptions":
    "假设：单一生产步骤；直接材料在开工时一次投入；加工成本（直接人工 + 制造费用）随加工进度均匀发生。",
  "processCosting.teachingTitle": "教学提示",
  "processCosting.teaching":
    "约当产量把未完工的产品折算成完工产品：完工 50% 的 300 件，加工成本按 150 件计。约当产量单位成本 = 成本 ÷ 约当产量，材料、加工分别计算。",
  "processCosting.inputs": "输入",
  "processCosting.sample": "载入教学样例 MA-8",
  "processCosting.block.opening": "月初在产品",
  "processCosting.block.openingNote": "月初尚在加工的产品数量及其已发生的成本。",
  "processCosting.block.production": "本月生产",
  "processCosting.block.productionNote": "本月投产与完工的数量；月末在产品数量由此算出。",
  "processCosting.block.costs": "本月成本",
  "processCosting.block.costsNote": "本月新发生、尚未分配的成本。",
  "processCosting.field.openingUnits": "月初在产品数量",
  "processCosting.field.openingCompletion": "月初在产品完工程度（%）",
  "processCosting.field.openingMaterials": "月初在产品直接材料成本",
  "processCosting.field.openingConversion": "月初在产品加工成本",
  "processCosting.field.unitsStarted": "本月投产数量",
  "processCosting.field.unitsCompleted": "本月完工数量",
  "processCosting.field.endingCompletion": "月末在产品完工程度（%）",
  "processCosting.field.currentMaterials": "本月直接材料成本",
  "processCosting.field.currentConversion": "本月加工成本",
  "processCosting.endingUnits": "月末在产品数量：{units}",
  "processCosting.issue.invalid_decimal": "请输入不小于 0、小数位数在允许范围内的数字。",
  "processCosting.issue.too_large": "超出本字段上限。",
  "processCosting.issue.completed_exceeds_available":
    "完工数量超过可完工数量（月初在产品 + 本月投产）。",
  "processCosting.issue.opening_cost_without_units":
    "有月初成本就要有月初在产品数量：请填数量，或把成本改为 0。",
  "processCosting.issue.zero_equivalent_units": "{cost}约当产量为 0，无法计算单位成本。",
  "processCosting.cost.materials": "材料",
  "processCosting.cost.conversion": "加工",
  "processCosting.incomplete": "填好九个字段，对照表随即显示。",
  "processCosting.results": "两种方法对照",
  "processCosting.column.item": "项目",
  "processCosting.column.weightedAverage": "加权平均法",
  "processCosting.column.fifo": "先进先出法",
  "processCosting.column.difference": "差额（加权平均法 − 先进先出法）",
  "processCosting.row.equivalentUnits": "约当产量（材料 / 加工）",
  "processCosting.row.unitCost": "约当产量单位成本（材料 / 加工 / 合计）",
  "processCosting.row.unitCostBasis": "加权平均法含月初成本，先进先出法只含本月成本。",
  "processCosting.row.completed": "完工产品成本",
  "processCosting.row.averageUnitCost": "完工产品平均单位成本",
  "processCosting.row.averageUnitCostBasis": "完工产品成本 ÷ 完工数量。",
  "processCosting.row.endingWip": "月末在产品成本（材料 + 加工）",
  "processCosting.fifoParts": "先进先出法三项构成",
  "processCosting.part.openingCost": "月初在产品成本",
  "processCosting.part.toFinishOpening": "月初在产品续做加工",
  "processCosting.part.startedAndCompleted": "本月投产并完工",
  "processCosting.higher": "加权平均法较高",
  "processCosting.lower": "加权平均法较低",
  "processCosting.same": "两者相同",
  "processCosting.notApplicable.openingNotCompleted": "不适用：完工数量少于月初在产品数量。",
  "processCosting.notApplicable.zeroEquivalentUnits":
    "不适用：先进先出法约当产量为 0（本月未投产）。",
  "processCosting.notApplicable.fifoNotApplicable": "不适用：先进先出法不适用。",
  "processCosting.notApplicable.noUnitsCompleted": "本月无完工产品，不适用",
  "processCosting.rounding": "各项四舍五入，合计按未舍入值计算。",
  "processCosting.principlesTitle": "会计原理",
  "processCosting.principles":
    "两种方法差在月初在产品成本是否与本月成本混合平均。加权平均法把月初成本与本月成本合在一起，除以全部约当产量；先进先出法先把月初在产品做完，只用本月成本除以本月约当产量，所以约当产量单位成本不同。完工产品平均单位成本又是另一口径：先进先出法下它还包含月初成本。",
  "processCosting.explain": "让 AI 解读这张对照表",
  "processCosting.explainBlocked": "改正输入后才能让 AI 解读。",
} as const satisfies Record<keyof typeof processCostingEn, string>;

export type ProcessCostingKey = keyof typeof processCostingEn;
export type ProcessCostingText = PageText<ProcessCostingKey>;

/** The page's text function: its own keys, else the shared label. */
export const processCostingText = (language: Language): ProcessCostingText =>
  pageText({ zh: processCostingZh, en: processCostingEn }, language);
