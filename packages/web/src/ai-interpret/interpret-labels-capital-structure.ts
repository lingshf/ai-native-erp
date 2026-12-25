// FAMA-99 (D1365): the `capitalStructure` scope's disclosure, matching its whitelist field for
// field. The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const capitalStructureInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送息税前利润、所得税税率、无风险报酬率、市场平均报酬率，三个方案的债务、税前债务资本成本与 β，以及本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；所填 13 项输入原文；服务端重算的结果：三个方案各自的股权资本成本、股权价值、企业价值与加权平均资本成本，税后息税前利润，举债高出的企业价值，以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: EBIT, the tax rate, the risk-free rate and market return, each plan's debt, pre-tax cost of debt and beta, and this page's results",
    detail:
      "Your question, the teaching flag and language; the thirteen inputs as typed; recomputed on the server: for each plan, cost of equity, equity value, enterprise value and weighted average cost of capital, the after-tax EBIT, the value borrowing adds, and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
