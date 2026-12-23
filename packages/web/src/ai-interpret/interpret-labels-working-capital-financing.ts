// FAMA-91 (D1341): the `workingCapitalFinancing` scope's disclosure, matching its whitelist field
// for field. The page's privacy text repeats `summary` and the last sentence of `detail` word for
// word.
export const workingCapitalFinancingInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送长期资产、稳定性与波动性流动资产、股东权益、长期债务与经营性流动负债，以及本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；所填 6 项输入原文；服务端重算的结果：长期资金来源，低谷与高峰各自的经营性流动资产、资产合计、临时性负债、闲置资金与易变现率，以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: long-term assets, permanent and temporary current assets, equity, long-term debt and spontaneous current liabilities, and this page's results",
    detail:
      "Your question, the teaching flag and language; the six inputs as typed; recomputed on the server: long-term sources and, at the trough and the peak, operating current assets, total assets, temporary debt, idle funds and the long-term funding ratio, and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
