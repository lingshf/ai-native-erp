// FAMA-19 (D945 ⑦): the `specialOrder` scope's disclosure, matching its whitelist row field for
// field. Kept beside interpret-labels.ts, which takes it in, so that file stays within 250 lines.
export const specialOrderInterpretLabels = {
  zh: {
    summary: "发送给 AI：本页的正常经营与特殊订单八项输入，以及服务端重算的差量分析与决定",
    detail:
      "你的追问、教学模式与界面语言；正常生产能力、正常销量、正常单价、单位变动成本、固定成本，特殊订单的数量、单价与专属成本；服务端用同一函数重算的剩余产能、被挤占销量、差量各项、决定、最低可接受单价与利润对照。不发公司名称、科目、凭证与往来单位。",
  },
  en: {
    summary:
      "Sent to AI: this page's eight regular-business and special-order inputs, with the incremental analysis and decision recomputed on the server",
    detail:
      "Your question, the teaching flag and language; the normal capacity, regular units, regular price, unit variable cost and fixed cost, and the order's units, price and specific fixed cost; the spare capacity, displaced units, each incremental figure, the decision, the minimum acceptable price and both profits, recomputed on the server with the page's own function. No company name, accounts, journals or parties.",
  },
} as const;
