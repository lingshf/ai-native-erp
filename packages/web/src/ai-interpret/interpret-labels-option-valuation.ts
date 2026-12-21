// FAMA-78 (D1312): the `optionValuation` scope's disclosure, matching its whitelist field for
// field. The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const optionValuationInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送股票现价、上行幅度、下行幅度、执行价格与一期无风险利率，以及本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；所填 5 项输入原文；服务端重算的结果：上行与下行股价，上行与下行时看涨期权到期价值，套期保值比率，借款，看涨期权价值，风险中性上行概率，看跌期权价值，内在价值与时间价值，以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: the current stock price, up move, down move, strike price and risk-free rate per period, and this page's results",
    detail:
      "Your question, the teaching flag and language; the five inputs as typed; recomputed on the server: the up and down prices, the call's payoffs if up and if down, the hedge ratio, the borrowing, the call value, the risk-neutral up probability, the put value, the intrinsic value and the time value, and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
