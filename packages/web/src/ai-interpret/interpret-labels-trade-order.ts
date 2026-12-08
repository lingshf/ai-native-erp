// AI-16 (D1008): the `tradeOrder` scope's disclosure, naming each whitelisted category in turn.
export const tradeOrderInterpretLabels = {
  zh: {
    summary:
      "本次发送给 AI 的数据：订单类型、合计、开票状态与前 10 行的数量和金额（不含订单号、往来单位、产品、税码与发票号）",
    detail:
      "你的追问、教学模式与界面语言；订单类型（采购 / 销售）、币种、订单日期、单价是否含税、舍入方式、是否由 AI 起草、不含税 / 税额 / 含税合计、开票状态、总行数；前 10 行的数量、单价、折扣、金额，以及已开票（扣除贷项后）、已贷项、未开票数量；未列出的行数。不含订单号、往来单位、产品、税码与发票号。",
  },
  en: {
    summary:
      "Sent to AI this time: order type, totals, invoicing status and the first 10 lines' quantities and amounts (no order number, party, product, tax code or invoice number)",
    detail:
      "Your question, the teaching flag and language; order type (purchase / sales), currency, order date, whether prices include tax, rounding, whether AI drafted it, net / tax / gross totals, invoicing status, line count; for the first 10 lines the quantity, unit price, discount, amounts, and the invoiced (net of credits), credited and remaining quantities; how many lines are not listed. No order number, party, product, tax code or invoice number.",
  },
} as const;
