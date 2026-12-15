// FAMA-60 (D1232): the `creditPolicy` scope's disclosure, matching its whitelist field for field.
// The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const creditPolicyInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送你填的变动成本率、资本成本率和两个方案的年赊销额、平均收现期、坏账损失率、现金折扣率、享受折扣的销售额比例、收账费用，以及本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；你填的输入原文；服务端重算的结果：两个方案各自的边际贡献、应收账款应计利息、坏账损失、现金折扣成本、收账费用与税前损益，各项差额，以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: your variable cost rate, cost of capital rate, both plans' credit sales, collection days, bad debt rate, discount rate, discount share and collection cost, and this page's results",
    detail:
      "Your question, the teaching flag and language; the inputs as typed; recomputed on the server: each plan's contribution, interest on receivables, bad debts, cash discount cost, collection cost and pre-tax profit, the differences, and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
