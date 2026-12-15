// FAMA-61 (D1233): the `optimalCashBalance` scope's disclosure, matching its whitelist field for
// field. The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const optimalCashBalanceInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送你填的全年现金需求量、每次转换成本、机会成本率和现行现金持有量，以及本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；你填的输入原文；服务端重算的结果：最佳与现行两种持有量各自的持有量、机会成本、交易成本、总成本与转换次数，总成本差额，以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: your annual cash requirement, cost per conversion, opportunity cost rate and current cash balance, and this page's results",
    detail:
      "Your question, the teaching flag and language; the inputs as typed; recomputed on the server: the optimal and the current balance with each one's opportunity cost, transaction cost, total cost and conversions, the total cost difference, and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
