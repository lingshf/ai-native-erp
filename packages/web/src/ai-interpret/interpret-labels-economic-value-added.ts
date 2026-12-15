// FAMA-57 (D1213 ④): the `economicValueAdded` scope's disclosure, matching its whitelist field for
// field. The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const economicValueAddedInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送你填的净利润、利息支出、研究开发费用调整项、所得税税率、平均所有者权益、平均带息负债、平均在建工程、资本成本率和本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；你填的输入原文；服务端重算的结果：税后调整额、税后净营业利润、调整后资本、资本成本、经济增加值与投入资本回报率，以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: your net profit, interest, R&D adjustment, tax rate, average equity, average interest-bearing debt, average construction in progress, cost rate and this page's results",
    detail:
      "Your question, the teaching flag and language; the inputs as typed; recomputed on the server: the after-tax adjustment, NOPAT, the adjusted capital, the capital charge, economic value added and the return on invested capital, and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
