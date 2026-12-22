// FAMA-81 (D1319): the `shortTermFinancing` scope's disclosure, matching its whitelist field for
// field. The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const shortTermFinancingInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送现金折扣率、折扣期、信用期、短期借款名义年利率与补偿性余额比例，以及本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；所填 5 项输入原文；服务端重算的结果：放弃现金折扣的成本、实际可用借款比例与短期借款实际利率，以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: the cash discount, discount period, credit period, nominal loan rate and compensating balance, and this page's results",
    detail:
      "Your question, the teaching flag and language; the five inputs as typed; recomputed on the server: the cost of forgoing the discount, the usable share of the loan and the effective loan rate, and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
