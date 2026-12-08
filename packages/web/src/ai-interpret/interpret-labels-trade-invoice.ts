// AI-21 (D1038): the `tradeInvoice` scope's disclosure, one phrase per whitelist category.
export const tradeInvoiceInterpretLabels = {
  zh: {
    summary:
      "本次发送给 AI 的数据：采购 / 销售方向、币种、记账日期、单据日期、到期日、现金折扣截止日与折扣率、今天的营业日、未结状态（未结 / 已结清 / 已冲销）与逾期天数、订单匹配状态与是否来自订单、是否由 AI 起草、不含税 / 税额 / 价税合计、剩余未结金额、收付款笔数与金额（含现金折扣）、各类调整（预付 / 预收、贷项、核销、取消、冲销）的笔数与金额、总行数；前 10 行的数量、单价、折扣、税率与金额；未列出的行数。不含发票号、往来单位、产品、科目、税码与订单号。",
    detail: "你的追问、教学模式与界面语言。逾期天数按服务器营业日计算。",
  },
  en: {
    summary:
      "Sent to AI this time: purchase / sales side, currency, accounting date, document date, due date, cash-discount date and rate, today's business day, open-item status (open / settled / cancelled) and days overdue, order-match status and whether it came from an order, whether AI drafted it, net / tax / gross totals, the open remainder, count and amounts of payments (including cash discounts), count and amount of each adjustment (advance, credit, apply, cancel, reverse), line count; quantity, unit price, discount, tax rate and amounts of the first 10 lines; how many lines are not listed. No invoice number, party, products, accounts, tax codes or order number.",
    detail:
      "Your question, the teaching flag and language. Days overdue use the server's business day.",
  },
} as const;
