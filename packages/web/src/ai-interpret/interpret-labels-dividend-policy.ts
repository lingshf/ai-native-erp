// FAMA-68 (D1265): the `dividendPolicy` scope's disclosure, matching its whitelist field for
// field. The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const dividendPolicyInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送本年净利润、下年投资所需资金、目标资本结构中权益资金比例与固定股利支付率，以及本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；所填 4 项输入原文；服务端重算的结果：投资所需权益资金，两种政策下的股利与留存收益，需外部权益筹资，股利差额，以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: net income for the year, the capital needed for next year's investment, the equity share of the target capital structure and the fixed payout ratio, and this page's results",
    detail:
      "Your question, the teaching flag and language; the four inputs as typed; recomputed on the server: the equity the investment needs, both policies' dividends and retained earnings, the new equity needed, the dividend difference, and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
