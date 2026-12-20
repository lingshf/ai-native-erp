// FAMA-72 (D1290): the `stockValuation` scope's disclosure, matching its whitelist field for field.
// The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const stockValuationInterpretLabels = {
  zh: {
    summary: "发送给 AI：发送最近一期每股股利、股利增长率、必要报酬率与市场价格，以及本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；所填 4 项输入原文；服务端重算的结果：预计下一年每股股利，每股价值，价值减价格，以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: the latest dividend, growth rate, required return and market price, and this page's results",
    detail:
      "Your question, the teaching flag and language; the four inputs as typed; recomputed on the server: next year's expected dividend, the value per share, the value less the price, and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
