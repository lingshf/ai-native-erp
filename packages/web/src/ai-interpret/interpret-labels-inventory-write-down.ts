// FAMA-22 (D979): the `inventoryWriteDown` scope's disclosure, matching its whitelist row field for field.
export const inventoryWriteDownInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：本页每项存货的六项输入，以及服务端重算的可变现净值、应有准备与本期计提或转回",
    detail:
      "你的追问、教学模式与界面语言；每项存货的名称、成本、估计售价、至完工将发生的成本、估计销售费用与已有准备（至多 8 项）；服务端用同一函数重算的每项可变现净值、应有准备、本期计提或转回、账面价值，以及合计与按总额比较的差额。不发公司名称、科目、凭证与往来单位。",
  },
  en: {
    summary:
      "Sent to AI: each inventory item's six inputs, with the net realizable value, required allowance and this period's provision or reversal recomputed on the server",
    detail:
      "Your question, the teaching flag and language; each item's label, cost, estimated selling price, cost to complete, selling costs and existing allowance (up to 8 items); each item's net realizable value, required allowance, provision or reversal and carrying amount, with the totals and the aggregate comparison's shortfall, recomputed on the server with the page's own function. No company name, accounts, journals or parties.",
  },
} as const;
