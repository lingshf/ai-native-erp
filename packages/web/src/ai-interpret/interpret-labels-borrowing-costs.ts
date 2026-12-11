// FAMA-50 (D1149): the `borrowingCosts` scope's disclosure, matching its whitelist field for
// field. The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const borrowingCostsInterpretLabels = {
  zh: {
    summary: "发送给 AI：发送你填的资本化期间、中断、专门借款、一般借款、支出和本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；你填的输入原文；服务端重算的结果：资本化月数，专门借款利息、闲置收益及其资本化与费用化金额，一般借款利息、资本化率、超额支出加权平均数及其资本化与费用化金额，资本化与费用化合计，以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: your capitalisation period, interruption, specific and general borrowings, expenditure, and this page's results",
    detail:
      "Your question, the teaching flag and language; the inputs as typed; recomputed on the server: the capitalised months, the specific borrowing's interest, idle income and the amounts capitalised and expensed, the general borrowings' interest, capitalisation rate, weighted excess expenditure and the amounts capitalised and expensed, the totals capitalised and expensed, and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
