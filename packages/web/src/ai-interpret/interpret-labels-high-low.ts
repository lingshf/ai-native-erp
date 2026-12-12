// FAMA-51 (D1166): the `highLow` scope's disclosure, matching its whitelist field for field. The
// page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const highLowInterpretLabels = {
  zh: {
    summary: "发送给 AI：发送你填的各期业务量与成本、预测业务量和本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；你填的输入原文；服务端重算的结果：高点与低点（期号、业务量、成本），单位变动成本、固定成本与预测成本，以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: your periods' activity and cost, the forecast activity, and this page's results",
    detail:
      "Your question, the teaching flag and language; the inputs as typed; recomputed on the server: the high and low points (period, activity, cost), the variable cost per unit, the fixed cost and the forecast cost, and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
