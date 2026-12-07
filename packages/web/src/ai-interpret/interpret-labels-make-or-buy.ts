// FAMA-21 (D959): the `makeOrBuy` scope's disclosure, matching its whitelist row field for field.
export const makeOrBuyInterpretLabels = {
  zh: {
    summary: "发送给 AI：本页自制或外购的八项输入，以及服务端重算的相关成本与决定",
    detail:
      "你的追问、教学模式与界面语言；需求数量、单位直接材料、直接人工、变动制造费用、可避免固定成本、分摊固定成本、外购单价与闲置产能收益；服务端用同一函数重算的自制各项相关成本、外购成本、差额、决定、最高可接受外购单价与完全成本对照。不发公司名称、科目、凭证与往来单位。",
  },
  en: {
    summary:
      "Sent to AI: this page's eight make-or-buy inputs, with the relevant costs and decision recomputed on the server",
    detail:
      "Your question, the teaching flag and language; the required units, unit direct materials, direct labour and variable overhead, the avoidable and allocated fixed costs, the purchase price and the idle capacity's income; each relevant cost of making, the purchase cost, the difference, the decision, the maximum acceptable purchase price and the full cost contrast, recomputed on the server with the page's own function. No company name, accounts, journals or parties.",
  },
} as const;
