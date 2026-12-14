// FAMA-56 (D1195 ④): the `costOfCapital` scope's disclosure, matching its whitelist field for field.
// The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const costOfCapitalInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送你填的无风险报酬率、β、市场平均报酬率、股利、股价、增长率、税前债务成本、税率、债务与股权市场价值和本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；你填的输入原文；服务端重算的结果：税后债务成本、两种方法估计的股权资本成本、债务权重、两个 WACC 与税盾效应，以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: your risk-free rate, beta, market return, dividend, share price, growth rate, pre-tax cost of debt, tax rate, the market values of debt and equity, and this page's results",
    detail:
      "Your question, the teaching flag and language; the inputs as typed; recomputed on the server: the after-tax cost of debt, both estimates of the cost of equity, the debt weight, both WACCs and the tax shield, and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
