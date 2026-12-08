// AI-18 (D1021): the `tradeInvoiceList` scope's disclosure, one phrase per whitelist category.
export const tradeInvoiceListInterpretLabels = {
  zh: {
    summary:
      "本次发送给 AI 的数据：今天的营业日；当前筛选（方向、记账日期区间、是否按往来单位筛选）；按方向和币种分组的张数、由 AI 起草的张数、含税合计、未结 / 已结清 / 已冲销张数与冲销金额、未结余额及未到期与逾期 1–30、31–60、61–90、91 天以上的分布。不含单据号与往来单位；组内只有一张时，合计就是该张发票的金额。",
    detail: "你的追问、教学模式与界面语言。账龄按服务器营业日计算。",
  },
  en: {
    summary:
      "Sent to AI this time: today's business day; the current filter (direction, accounting date range, whether filtered by party); per direction and currency, the invoice count, how many AI drafted, gross total, open / settled / cancelled counts and the cancelled amount, the open balance split into not due and 1–30, 31–60, 61–90 and 91+ days overdue. No document numbers or parties; when a group has only one invoice, its total is that invoice's amount.",
    detail: "Your question, the teaching flag and language. Ageing uses the server's business day.",
  },
} as const;
