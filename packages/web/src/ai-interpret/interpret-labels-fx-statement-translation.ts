// FAMA-63 (D1251): the `fxStatementTranslation` scope's disclosure, matching its whitelist field
// for field. The page's privacy text repeats `summary` and the last sentence of `detail` word for
// word.
export const fxStatementTranslationInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送境外子公司的外币报表数、上年折算后的人民币余额、三个汇率，以及本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；所填 9 项输入原文；服务端重算的结果：折算后的资产、负债、实收资本、净利润、期末未分配利润、期末其他综合收益（外币报表折算差额）、本年外币报表折算差额，以及本页可说的结论。外币对照列不发送。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: the subsidiary's figures in foreign currency, last year's translated balances in RMB, the three rates, and this page's results",
    detail:
      "Your question, the teaching flag and language; the nine inputs as typed; recomputed on the server: the translated assets, liabilities, paid-in capital and net profit, the closing retained earnings, the closing translation difference in other comprehensive income, this year's translation difference, and the conclusions this page may state. The foreign-currency comparison is not sent. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
