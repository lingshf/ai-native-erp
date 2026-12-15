// FAMA-58 (D1217 ④): the `shareBasedPayment` scope's disclosure, matching its whitelist field for
// field. The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const shareBasedPaymentInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送你填的期权公允价值、每人份数、授予人数、等待期年数、各年末离职人数、行权价、每股面值、行权人数和本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；你填的输入原文；服务端重算的结果：各年预计可行权人数、累计成本与当期费用，实际可行权人数，费用合计，行权分录金额，以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: your option fair value, options per person, grantees, vesting years, leavers each year end, exercise price, par value, persons exercising and this page's results",
    detail:
      "Your question, the teaching flag and language; the inputs as typed; recomputed on the server: each year's expected vesting persons, cumulative cost and expense, the persons who vested, the total expense, the exercise entry's amounts, and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
