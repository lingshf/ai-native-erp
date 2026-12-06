// FAMA-18 (D944): the bad debt allowance page's text, downloaded with its lazy chunk. The entry
// adds only the navigation label `shell.badDebtAllowance`.
import { type PageText, pageText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";

export const badDebtAllowanceEn = {
  "badDebt.title": "Bad debt allowance (aging method)",
  "badDebt.description":
    "Estimate the loss on each ageing bucket to find the balance the allowance should have, then compare it with the balance before adjustment for this period's provision or reversal.",
  "badDebt.noJournal":
    "This page only calculates; it reads nothing from the books or the ageing report and creates no journal.",
  "badDebt.teachingTitle": "Teaching note",
  "badDebt.teaching":
    "Estimated loss = balance × loss rate. Required allowance = the sum of the estimated losses. This period's adjustment = required allowance − allowance before adjustment.",
  "badDebt.inputs": "Inputs",
  "badDebt.sample": "Load teaching sample FA-7",
  "badDebt.buckets": "Ageing buckets",
  "badDebt.label": "Ageing bucket",
  "badDebt.balance": "Receivable balance",
  "badDebt.rate": "Loss rate (%)",
  "badDebt.estimatedLoss": "Estimated loss",
  "badDebt.actions": "Actions",
  "badDebt.rowN": "bucket {row}",
  "badDebt.fieldOf": "{row}: {field}",
  "badDebt.addRow": "Add a bucket",
  "badDebt.remove": "Remove",
  "badDebt.removeRow": "Remove {row}",
  "badDebt.maxRows": "At most 8 ageing buckets.",
  "badDebt.existingAllowance": "Allowance before adjustment",
  "badDebt.existingNote": "Enter a debit balance as a negative number.",
  "badDebt.issue.invalid_label": "Enter a name of 1 to 40 characters that is not only spaces.",
  "badDebt.issue.invalid_decimal": "Enter a number of 0 or more with up to 2 decimals.",
  "badDebt.issue.invalid_signed": "Enter a number with up to 2 decimals.",
  "badDebt.issue.too_large.balance": "Too large (at most 1,000,000,000,000).",
  "badDebt.issue.too_large.rate": "At most 100.",
  "badDebt.issue.too_large.existingAllowance": "Too large (at most 1,000,000,000,000 either way).",
  "badDebt.issue.buckets_out_of_range": "Enter 1 to 8 ageing buckets.",
  "badDebt.incomplete": "Fill in every bucket and the balance; the result appears once valid.",
  "badDebt.results": "Allowance and this period's adjustment",
  "badDebt.lossTable": "Estimated loss by ageing bucket",
  "badDebt.total": "Total",
  "badDebt.rounding": "Each figure is rounded; totals are calculated from unrounded values.",
  "badDebt.adjustment": "This period's adjustment",
  "badDebt.direction.provision": "Provision",
  "badDebt.direction.reversal": "Reversal",
  "badDebt.direction.none": "No adjustment needed",
  "badDebt.required": "Required allowance {required} − before adjustment {existing}",
  "badDebt.journal": "Journal preview",
  "badDebt.previewOnly": "Preview only; nothing is posted.",
  "badDebt.debit": "Dr {account}",
  "badDebt.credit": "Cr {account}",
  "badDebt.expense": "Bad debt expense",
  "badDebt.allowance": "Allowance for doubtful accounts",
  "badDebt.net": "Net receivables {net}; allowance to receivables {ratio}",
  "badDebt.ratio": "{value}%",
  "badDebt.noReceivables": "No receivables; not applicable",
  "badDebt.principlesTitle": "Accounting principles",
  "badDebt.principlesRequired":
    "The required allowance is the balance the allowance should have at period end; this period's provision is only the difference from the balance before adjustment, so the two are different figures.",
  "badDebt.principlesDebit":
    "If the balance before adjustment is a debit, write-offs exceeded the allowance, so the provision must also make up that shortfall.",
  "badDebt.explain": "Ask AI to interpret this allowance",
  "badDebt.explainBlocked": "Correct the inputs to ask AI.",
} as const;

export const badDebtAllowanceZh = {
  "badDebt.title": "坏账准备（账龄分析法）",
  "badDebt.description":
    "按账龄分组估计损失，算出坏账准备应有余额，与调整前余额比较得出本期计提或转回。",
  "badDebt.noJournal": "本页只计算，不读公司账簿与账龄表，也不生成凭证。",
  "badDebt.teachingTitle": "教学提示",
  "badDebt.teaching":
    "估计损失 = 应收余额 × 损失率；坏账准备应有余额 = 各组估计损失之和；本期调整 = 应有余额 − 调整前余额。",
  "badDebt.inputs": "输入",
  "badDebt.sample": "载入教学样例 FA-7",
  "badDebt.buckets": "账龄组",
  "badDebt.label": "账龄组名称",
  "badDebt.balance": "应收余额",
  "badDebt.rate": "估计损失率（%）",
  "badDebt.estimatedLoss": "估计损失",
  "badDebt.actions": "操作",
  "badDebt.rowN": "第 {row} 组",
  "badDebt.fieldOf": "{row}：{field}",
  "badDebt.addRow": "加一组",
  "badDebt.remove": "删除",
  "badDebt.removeRow": "删除{row}",
  "badDebt.maxRows": "最多 8 个账龄组。",
  "badDebt.existingAllowance": "调整前坏账准备余额",
  "badDebt.existingNote": "借方余额填负数。",
  "badDebt.issue.invalid_label": "名称填 1–40 个字，不能全是空格。",
  "badDebt.issue.invalid_decimal": "请输入不小于 0、最多 2 位小数的数字。",
  "badDebt.issue.invalid_signed": "请输入最多 2 位小数的数字。",
  "badDebt.issue.too_large.balance": "超出上限（不超过 1,000,000,000,000）。",
  "badDebt.issue.too_large.rate": "不能超过 100。",
  "badDebt.issue.too_large.existingAllowance": "超出上限（绝对值不超过 1,000,000,000,000）。",
  "badDebt.issue.buckets_out_of_range": "请填 1–8 个账龄组。",
  "badDebt.incomplete": "填好每个账龄组和调整前余额，结果随即显示。",
  "badDebt.results": "坏账准备与本期调整",
  "badDebt.lossTable": "各账龄组估计损失",
  "badDebt.total": "合计",
  "badDebt.rounding": "各项四舍五入，合计按未舍入值计算。",
  "badDebt.adjustment": "本期调整",
  "badDebt.direction.provision": "计提",
  "badDebt.direction.reversal": "转回",
  "badDebt.direction.none": "无需调整",
  "badDebt.required": "应有余额 {required} − 调整前余额 {existing}",
  "badDebt.journal": "分录预览",
  "badDebt.previewOnly": "仅预览，不记账。",
  "badDebt.debit": "借：{account}",
  "badDebt.credit": "贷：{account}",
  "badDebt.expense": "信用减值损失",
  "badDebt.allowance": "坏账准备",
  "badDebt.net": "应收款项账面价值 {net}；准备占应收比例 {ratio}",
  "badDebt.ratio": "{value}%",
  "badDebt.noReceivables": "应收余额为 0，不适用",
  "badDebt.principlesTitle": "会计原理",
  "badDebt.principlesRequired":
    "应有余额是期末坏账准备应当保留的余额；本期计提只是它与调整前余额的差额，两者不是同一个数。",
  "badDebt.principlesDebit":
    "若调整前为借方余额，说明本期核销超过了原有准备，计提时要把这部分一并补足，所以计提更多。",
  "badDebt.explain": "让 AI 解读坏账准备",
  "badDebt.explainBlocked": "改正输入后才能让 AI 解读。",
} as const satisfies Record<keyof typeof badDebtAllowanceEn, string>;

export type BadDebtAllowanceKey = keyof typeof badDebtAllowanceEn;
export type BadDebtAllowanceText = PageText<BadDebtAllowanceKey>;

/** The page's text function: its own keys, else the shared label. */
export const badDebtAllowanceText = (language: Language): BadDebtAllowanceText =>
  pageText({ zh: badDebtAllowanceZh, en: badDebtAllowanceEn }, language);
