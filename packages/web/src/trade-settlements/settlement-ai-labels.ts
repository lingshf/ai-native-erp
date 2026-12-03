// AI-08 (D866): the "✦ AI settlement suggestion" panel's own words; only its lazy chunk imports this.
// Words that already exist in the shared labels (close, cancel, total, due date…) are reused there.
// The disclosure matches the §2.1 AI-08 whitelist row field for field. Only codes the user can act
// on get their own words; the model-side codes (unknown_item, exceeds_amount…) show `ai.response`.
export const settlementAiLabels = {
  zh: {
    title: "AI 建议核销",
    summary: "本次发送给 AI 的数据",
    detail:
      "公司、方向、往来单位代码、币种、核销日期、金额、界面语言、补充说明；该往来单位该方向该币种到期最早的至多 50 个未结项的单号、单据日、到期日、现金折扣日、未结含税额。不发名称、其他往来单位与发票明细。",
    demoScope: "演示 AI 不联网，按到期先后核销。",
    amount: "本次金额",
    date: "核销日期",
    note: "补充说明（可选）",
    send: "建议",
    apply: "放入核销选择",
    replace: "替换当前选择？",
    applied: "由 AI 建议，请核对后再预览和保存",
    issues: {
      no_open_items: "没有可核销的未结项",
      amount: "金额无效",
      scope_too_large: "数据超出上限",
      "api.error.tradeDocument.stale": "未结项刚被改动，请重新建议",
    } as Record<string, string>,
  },
  en: {
    title: "AI settlement suggestion",
    summary: "Data sent to AI",
    detail:
      "Company, side, party code, currency, settlement date, amount, page language, note; number, document date, due date, cash discount date and remaining gross of at most the 50 earliest-due open items of this party, side and currency. No names, other parties or invoice lines.",
    demoScope: "Demo AI is offline and settles the earliest due first.",
    amount: "Amount",
    date: "Settlement date",
    note: "Note (optional)",
    send: "Suggest",
    apply: "Put into selection",
    replace: "Replace the current selection?",
    applied: "Suggested by AI. Check it before you preview and save.",
    issues: {
      no_open_items: "No open items to settle",
      amount: "Invalid amount",
      scope_too_large: "Too much data",
      "api.error.tradeDocument.stale": "An open item just changed; ask again",
    } as Record<string, string>,
  },
} as const;

export type SettlementAiText = (typeof settlementAiLabels)[keyof typeof settlementAiLabels];
