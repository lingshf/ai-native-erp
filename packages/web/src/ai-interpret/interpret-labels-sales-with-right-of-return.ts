// FAMA-94 (D1352): the `salesWithRightOfReturn` scope's disclosure, matching its whitelist field
// for field. The page's privacy text repeats `summary` and the last sentence of `detail` word for
// word.
export const salesWithRightOfReturnInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送销售数量、单位售价、单位成本、销售时与资产负债表日的退货率和实际退货数量，以及本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；所填 6 项输入原文；服务端重算的结果：销售时、资产负债表日调整后与退货期满的应付退货款与应收退货成本，退还价款与收回商品成本，各时点确认的收入与成本及累计数，以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: the units sold, the unit price and cost, the return rates at sale and at the balance sheet date and the units returned, and this page's results",
    detail:
      "Your question, the teaching flag and language; the six inputs as typed; recomputed on the server: the refund liability and return asset at sale, after the balance sheet date adjustment and when returns end, the refunds paid and the cost of goods taken back, the revenue and cost recognised at each step and in total; and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
