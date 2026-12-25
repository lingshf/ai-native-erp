// FAMA-98 (D1364): the `significantFinancing` scope's disclosure, matching its whitelist field for
// field. The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const significantFinancingInterpretLabels = {
  zh: {
    summary: "发送给 AI：发送所选付款方式、合同对价、间隔年数与折现率，以及本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；所选付款方式与所填 3 项输入原文；服务端重算的结果：交易价格、融资成分，逐年明细第 1 年与最后一年的利息和期末余额（不发逐年明细），以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: the payment timing, contract consideration, interval in years and discount rate, and this page's results",
    detail:
      "Your question, the teaching flag and language; the payment timing and the three inputs as typed; recomputed on the server: the transaction price, the financing component, and the interest and closing balance of the first and last years (not the whole schedule); and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
