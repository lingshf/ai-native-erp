// AI-19 (D1026): the `tradeOrderList` scope's disclosure, one phrase per whitelist category.
export const tradeOrderListInterpretLabels = {
  zh: {
    summary:
      "本次发送给 AI 的数据：当前筛选（方向、订单日期区间、开票状态、是否按往来单位筛选）；按方向和币种分组的张数、由 AI 起草的张数、行数、净额 / 税额 / 价税合计，以及未开票、部分开票、全部开票的张数与价税合计。不含订单号与往来单位；组内只有一张时，合计就是该张订单的金额。",
    detail: "你的追问、教学模式与界面语言。开票状态是已存储的值，不按营业日计算。",
  },
  en: {
    summary:
      "Sent to AI this time: the current filter (direction, order date range, invoicing status, whether filtered by party); per direction and currency, the order count, how many AI drafted, line count, net / tax / gross totals, and the count and gross of orders not invoiced, partly invoiced and fully invoiced. No order numbers or parties; when a group has only one order, its total is that order's amount.",
    detail:
      "Your question, the teaching flag and language. The invoicing status is stored, not worked out from the business day.",
  },
} as const;
