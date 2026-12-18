// FAMA-71 (D1285): the `bondValuation` scope's disclosure, matching its whitelist field for field.
// The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const bondValuationInterpretLabels = {
  zh: {
    summary: "发送给 AI：发送面值、票面利率、折现率、期限与市场价格，以及本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；所填 5 项输入原文；服务端重算的结果：每年利息，利息现值，本金现值，债券价值，价值减价格，以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: the face value, coupon rate, discount rate, term and market price, and this page's results",
    detail:
      "Your question, the teaching flag and language; the five inputs as typed; recomputed on the server: the annual interest, the present values of interest and of principal, the bond value, the value less the price, and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
