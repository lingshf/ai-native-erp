// FAMA-83 (D1322): the `portfolioRisk` scope's disclosure, matching its whitelist field for field.
// The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const portfolioRiskInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送两种证券的预期报酬率与标准差、投资于 A 的比例与相关系数，以及本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；所填 6 项输入原文；服务端重算的结果：投资于 B 的比例、组合预期报酬率、组合标准差与加权平均标准差，以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: the two securities' expected returns and standard deviations, the share in A and the correlation, and this page's results",
    detail:
      "Your question, the teaching flag and language; the six inputs as typed; recomputed on the server: the share in B, the expected portfolio return, the portfolio standard deviation and the weighted average standard deviation, and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
