// AI-26 (D1092 §3): the `businessEvent` scope's disclosure, matching its whitelist field for field;
// loaded with the lazy panel only. Opening the panel sends nothing; sending does.
export const businessEventInterpretLabels = {
  zh: {
    summary:
      "打开面板不发送；提交时发送给 AI：事件的操作、状态与日期，收付款的方向、币种与金额，每个匹配的含义、规则版次、所选科目的代码、名称、类别与正常余额方向以及各组候选范围，计划分录的类型、按科目汇总的借贷（至多 40 个科目）与合计，统计数量，核销行数，以及实际已生成的总账凭证数",
    detail:
      "你的追问、教学模式与界面语言。来源单据、摘要、服务与往来方、规则编码、维度、回执、队列错误与原因以及任何编号不发送。计划分录只是预览，是否已过账只看实际凭证数。",
  },
  en: {
    summary:
      "Opening the panel sends nothing; Send shares with AI: the event's operation, status and date; a cash event's direction, currency and amount; each match's meaning, rule revision, the chosen account's code, name, category and normal side, and every candidate scope; the planned entries' role, debit and credit per account (at most 40 accounts) and totals; the statistics quantity; the cleared line count; and how many general ledger entries were actually posted",
    detail:
      "Your question, the teaching flag and language. Source documents, memos, services and parties, rule codes, dimensions, the receipt, queue errors and reasons and any id are not sent. Planned entries are only a preview; whether anything was posted comes from the posted entry count alone.",
  },
} as const;
