// AI-20 (D1032): the `tradeQuoteList` scope's disclosure, one phrase per whitelist category.
export const tradeQuoteListInterpretLabels = {
  zh: {
    summary:
      "本次发送给 AI 的数据：营业日；按币种分组的张数、由 AI 起草的张数、行数、净额 / 税额 / 价税合计，以及有效、已过期、已转订单的张数与价税合计。按全部报价统计，不只是已加载的页；不含报价号、订单号与客户；组内只有一张时，合计就是该张报价的金额。",
    detail: "你的追问、教学模式与界面语言。有效、已过期按营业日判定，与列表上的状态一致。",
  },
  en: {
    summary:
      "Sent to AI this time: the business day; per currency, the quote count, how many AI drafted, line count, net / tax / gross totals, and the count and gross of open, expired and converted-to-order quotes. Counted over all quotes, not just the loaded pages; no quote numbers, order numbers or customers; when a group has only one quote, its total is that quote's amount.",
    detail:
      "Your question, the teaching flag and language. Open and expired are worked out on the business day, as the list's statuses are.",
  },
} as const;
