// FAMA-70 (D1278): the `fundingNeedForecast` scope's disclosure, matching its whitelist field for
// field. The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const fundingNeedForecastInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送基期与预计销售收入、基期经营资产与经营负债、预计销售净利率、股利支付率与可动用的金融资产，以及本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；所填 7 项输入原文；服务端重算的结果：销售收入增加，经营资产与经营负债增加，融资总需求，留存收益增加，外部融资额，以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: base-year and forecast sales, base-year operating assets and liabilities, the forecast net profit margin, the payout ratio and the available financial assets, and this page's results",
    detail:
      "Your question, the teaching flag and language; the seven inputs as typed; recomputed on the server: the increase in sales, in operating assets and in operating liabilities, the total financing need, the increase in retained earnings, the external financing, and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
