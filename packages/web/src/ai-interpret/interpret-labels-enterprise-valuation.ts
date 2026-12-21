// FAMA-73 (D1299): the `enterpriseValuation` scope's disclosure, matching its whitelist field for
// field. The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const enterpriseValuationInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送第 1 至 3 年实体现金流量、加权平均资本成本、永续增长率与净债务，以及本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；所填 6 项输入原文；服务端重算的结果：第 1 至 3 年现值，预测期现值合计，终值，终值现值，企业实体价值，股权价值，以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: the free cash flows for years 1 to 3, the cost of capital, the growth rate and net debt, and this page's results",
    detail:
      "Your question, the teaching flag and language; the six inputs as typed; recomputed on the server: the present values of years 1 to 3, their total, the terminal value and its present value, the entity value, the equity value, and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
