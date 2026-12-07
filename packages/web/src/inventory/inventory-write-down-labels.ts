// FAMA-22 (D979): the inventory write-down page's text, downloaded with its lazy chunk. The entry
// adds only the navigation label `shell.inventoryWriteDown`.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";

export const inventoryWriteDownEn = {
  "writeDown.title": "Inventory write-down (lower of cost and NRV)",
  "writeDown.description":
    "Inventory is measured at the lower of cost and net realizable value; compare item by item, never in total.",
  "writeDown.noJournal":
    "This page only calculates; it reads nothing from the books or the stock ledger and creates no journal.",
  "writeDown.assumptions":
    "Assumptions: the allowance is set for each item; the selling price, costs to complete and selling costs are the company's estimates; contracted and uncontracted quantities are not split; materials held for production are judged by their finished goods and are not covered here.",
  "writeDown.teachingTitle": "Teaching note",
  "writeDown.teaching":
    "Net realizable value = estimated selling price − costs to complete − selling costs. Required allowance = cost − net realizable value when positive, at most the cost. This period's adjustment = required − existing allowance.",
  "writeDown.inputs": "Inputs",
  "writeDown.sample": "Load teaching sample FA-9",
  "writeDown.items": "Inventory items",
  "writeDown.label": "Inventory item",
  "writeDown.cost": "Cost at period end",
  "writeDown.sellingPrice": "Estimated selling price",
  "writeDown.costToComplete": "Estimated costs to complete",
  "writeDown.sellingCosts": "Estimated selling costs and related taxes",
  "writeDown.existingAllowance": "Existing allowance for this item",
  "writeDown.actions": "Actions",
  "writeDown.rowN": "item {row}",
  "writeDown.fieldOf": "{row}: {field}",
  "writeDown.addRow": "Add an item",
  "writeDown.remove": "Remove",
  "writeDown.removeRow": "Remove {row}",
  "writeDown.maxRows": "At most 8 inventory items.",
  "writeDown.issue.invalid_label": "Enter a name of 1 to 40 characters that is not only spaces.",
  "writeDown.issue.invalid_decimal": "Enter a number of 0 or more with up to 2 decimals.",
  "writeDown.issue.too_large": "Too large (at most 1,000,000,000,000).",
  "writeDown.issue.allowance_exceeds_cost": "The existing allowance cannot exceed the item's cost.",
  "writeDown.issue.items_out_of_range": "Enter 1 to 8 inventory items.",
  "writeDown.incomplete": "Fill in every item; the result appears once valid.",
  "writeDown.results": "Write-down by item and this period's adjustment",
  "writeDown.itemTable": "Write-down by item",
  "writeDown.netRealizableValue": "Net realizable value",
  "writeDown.requiredAllowance": "Required allowance",
  "writeDown.adjustment": "This period's adjustment",
  "writeDown.carryingAmount": "Carrying amount at period end",
  "writeDown.nrvBelowZero": "Net realizable value is negative; the write-down stops at cost.",
  "writeDown.totals": "Totals",
  "writeDown.provision": "Provision",
  "writeDown.reversal": "Reversal",
  "writeDown.none": "No adjustment",
  "writeDown.required": "Required allowance {required} − existing allowance {existing}",
  "writeDown.aggregate": "Comparing in total, only as a contrast",
  "writeDown.aggregateLine":
    "In total: shortfall {shortfall}; item by item: required allowance {required}",
  "writeDown.aggregateNote": "One item's gain in value may not offset another item's loss.",
  "writeDown.journal": "Journal preview",
  "writeDown.journalNone": "Nothing changes, so there is no entry.",
  "writeDown.previewOnly": "Preview only; nothing is posted.",
  "writeDown.debit": "Dr {account}",
  "writeDown.credit": "Cr {account}",
  "writeDown.account.资产减值损失": "Impairment loss",
  "writeDown.account.存货跌价准备": "Allowance for inventory write-down",
  "writeDown.usGaap":
    "US GAAP does not allow a write-down to be reversed; Chinese standards and IFRS reverse it within the amount provided before.",
  "writeDown.principlesTitle": "Accounting principles",
  "writeDown.principlesNrv":
    "Net realizable value is what the item will bring in once finished and sold; when it is below cost, the difference is a loss now, not when the item is sold.",
  "writeDown.principlesItem":
    "Each item is compared on its own: a total would let the gain on one item hide the loss on another.",
  "writeDown.principlesReversal":
    "When the reasons for a write-down no longer hold, it is reversed, but never by more than the allowance held, so the carrying amount never exceeds cost.",
  "writeDown.explain": "Ask AI to interpret this write-down",
  "writeDown.explainBlocked": "Correct the inputs to ask AI.",
} as const;

export const inventoryWriteDownZh = {
  "writeDown.title": "存货跌价准备",
  "writeDown.description": "存货按成本与可变现净值孰低计量；逐项比较，不能用总额相抵。",
  "writeDown.noJournal": "本页只计算，不读公司账簿与库存台账，也不生成凭证。",
  "writeDown.assumptions":
    "假设：逐个存货项目计提；估计售价、至完工成本与销售费用已由企业估计；不区分有合同与无合同部分；用于生产的材料按其产成品判断，本页不做。",
  "writeDown.teachingTitle": "教学提示",
  "writeDown.teaching":
    "可变现净值 = 估计售价 − 至完工估计将要发生的成本 − 估计的销售费用和相关税费；应有准备 = 成本高于可变现净值的差额，以成本为限；本期调整 = 应有准备 − 已有准备。",
  "writeDown.inputs": "输入",
  "writeDown.sample": "载入教学样例 FA-9",
  "writeDown.items": "存货项目",
  "writeDown.label": "存货项目名称",
  "writeDown.cost": "期末账面成本",
  "writeDown.sellingPrice": "估计售价",
  "writeDown.costToComplete": "至完工估计将要发生的成本",
  "writeDown.sellingCosts": "估计的销售费用和相关税费",
  "writeDown.existingAllowance": "该项已有跌价准备余额",
  "writeDown.actions": "操作",
  "writeDown.rowN": "第 {row} 项",
  "writeDown.fieldOf": "{row}：{field}",
  "writeDown.addRow": "加一项",
  "writeDown.remove": "删除",
  "writeDown.removeRow": "删除{row}",
  "writeDown.maxRows": "最多 8 个存货项目。",
  "writeDown.issue.invalid_label": "名称填 1–40 个字，不能全是空格。",
  "writeDown.issue.invalid_decimal": "请输入不小于 0、最多 2 位小数的数字。",
  "writeDown.issue.too_large": "超出上限（不超过 1,000,000,000,000）。",
  "writeDown.issue.allowance_exceeds_cost": "已有准备不能超过该项成本。",
  "writeDown.issue.items_out_of_range": "请填 1–8 个存货项目。",
  "writeDown.incomplete": "填好每个存货项目，结果随即显示。",
  "writeDown.results": "逐项跌价准备与本期调整",
  "writeDown.itemTable": "逐项计提",
  "writeDown.netRealizableValue": "可变现净值",
  "writeDown.requiredAllowance": "应有准备",
  "writeDown.adjustment": "本期调整",
  "writeDown.carryingAmount": "期末账面价值",
  "writeDown.nrvBelowZero": "可变现净值为负，减记以成本为限",
  "writeDown.totals": "合计",
  "writeDown.provision": "计提",
  "writeDown.reversal": "转回",
  "writeDown.none": "无需调整",
  "writeDown.required": "应有准备 {required} − 已有准备 {existing}",
  "writeDown.aggregate": "总额比较对照（只作对照）",
  "writeDown.aggregateLine": "按总额比较：差额 {shortfall}；逐项比较：应有准备 {required}",
  "writeDown.aggregateNote": "一项的增值不能抵消另一项的跌价。",
  "writeDown.journal": "分录预览",
  "writeDown.journalNone": "本期无需调整，没有分录。",
  "writeDown.previewOnly": "仅预览，不记账。",
  "writeDown.debit": "借：{account}",
  "writeDown.credit": "贷：{account}",
  "writeDown.account.资产减值损失": "资产减值损失",
  "writeDown.account.存货跌价准备": "存货跌价准备",
  "writeDown.usGaap":
    "美国准则（US GAAP）不允许转回；中国企业会计准则与 IFRS 允许在原计提金额内转回。",
  "writeDown.principlesTitle": "会计原理",
  "writeDown.principlesNrv":
    "可变现净值是存货完工并售出后能收回的金额；低于成本时，差额现在就是损失，不等到出售时才确认。",
  "writeDown.principlesItem": "逐项比较：若按总额比较，一项的增值会掩盖另一项的跌价。",
  "writeDown.principlesReversal":
    "以前减记的因素消失时转回，但不超过原已计提的金额，所以账面价值不会高于成本。",
  "writeDown.explain": "让 AI 解读存货跌价准备",
  "writeDown.explainBlocked": "改正输入后才能让 AI 解读。",
} as const satisfies Record<keyof typeof inventoryWriteDownEn, string>;

export type InventoryWriteDownKey = keyof typeof inventoryWriteDownEn;
export type InventoryWriteDownText = PageText<InventoryWriteDownKey>;

/** The page's text function: its own keys, else the shared label. */
export const inventoryWriteDownText = (language: Language): InventoryWriteDownText =>
  pageText({ zh: inventoryWriteDownZh, en: inventoryWriteDownEn }, language);
