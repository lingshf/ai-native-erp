// AI-17 (D1012): the `tradeQuote` scope's disclosure, one phrase per whitelist category.
export const tradeQuoteInterpretLabels = {
  zh: {
    summary:
      "本次发送给 AI 的数据：币种、报价日期、有效期至、营业日、报价状态与剩余天数、单价是否含税、舍入方式、是否由 AI 起草、不含税 / 税额 / 含税合计、总行数；前 10 行的数量、单价、折扣与金额；未列出的行数。不含报价号、客户、产品、税码与订单号。",
    detail: "你的追问、教学模式与界面语言。状态按服务器营业日计算。",
  },
  en: {
    summary:
      "Sent to AI this time: currency, quote date, valid-until date, business day, quote status and days left, whether unit prices include tax, rounding, whether AI drafted it, net / tax / gross totals, line count; quantity, unit price, discount and amounts of the first 10 lines; how many lines are not listed. No quote number, customer, products, tax codes or order number.",
    detail: "Your question, the teaching flag and language. Status uses the server's business day.",
  },
} as const;
