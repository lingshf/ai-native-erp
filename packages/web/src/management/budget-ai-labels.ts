// FAMA-08 (D861): the "✦ AI draft budget" panel's words; only its lazy chunk imports this. The
// disclosure matches the §2.1 budget-draft whitelist row (D832) field for field.
export const budgetDraftLabels = {
  zh: {
    title: "AI 起草预算",
    collapse: "收起",
    summary: "本次发送给 AI 的数据：你的语句，及本月各可预算科目的上月实际与现有预算",
    detail:
      "你的语句（原文，至多 500 字）；目标月份；每个可预算的收入、费用科目一行：代码、名称、报表分组、上月已过账净发生额与本月现有预算（如有），至多 200 行。不发凭证、往来单位与维度值。",
    demoScope: "演示 AI 不访问网络，数据不离开本机；只认语句“按上月实际，收入增长 10%，费用持平”。",
    prompt: "预算要求（至多 500 字）",
    example: "按上月实际，收入增长 10%，费用持平",
    send: "起草",
    cancel: "取消",
    filled: "候选值已填入预算列，标为“AI 候选（未保存）”。请核对后保存；保存之前不会入库。",
    invalid: "AI 未给出可用的候选：",
    issues: {
      too_many_accounts: "可预算科目超过 200 个，请先选一个报表分组缩小范围",
      scope_too_large: "数据超出 AI 起草的上限，请先选一个报表分组",
      invalid: "AI 的回答不符合预算规则，未填入任何值",
    } as Record<string, string>,
  },
  en: {
    title: "AI draft budget",
    collapse: "Collapse",
    summary:
      "Data sent to AI: your sentence, and each budgetable account's last-month actual and current budget",
    detail:
      "Your sentence (verbatim, up to 500 characters); the target month; one line per budgetable revenue or expense account: code, name, report group, last month's posted net activity and this month's current budget (if any), up to 200 lines. No journals, parties or dimension values are sent.",
    demoScope:
      "Demo AI makes no network calls; data stays on this machine. It only accepts the sentence “按上月实际，收入增长 10%，费用持平” (last month's actual, revenue +10%, expenses flat).",
    prompt: "Budget instruction (up to 500 characters)",
    example: "按上月实际，收入增长 10%，费用持平",
    send: "Draft",
    cancel: "Cancel",
    filled:
      "The candidate is in the budget column, marked “AI candidate (not saved)”. Check it and save; nothing is stored before you do.",
    invalid: "AI gave no usable candidate:",
    issues: {
      too_many_accounts: "More than 200 budgetable accounts; choose a report group first",
      scope_too_large: "The data exceeds the AI draft limit; choose a report group first",
      invalid: "The AI answer broke the budget rules; nothing was filled",
    } as Record<string, string>,
  },
} as const;

export type BudgetDraftText = (typeof budgetDraftLabels)[keyof typeof budgetDraftLabels];
