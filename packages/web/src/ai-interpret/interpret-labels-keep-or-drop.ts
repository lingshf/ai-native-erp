// FAMA-23 (D980): the `keepOrDrop` scope's disclosure, matching its whitelist row field for field.
export const keepOrDropInterpretLabels = {
  zh: {
    summary: "发送给 AI：本页亏损产品是否停产的六项输入，以及服务端重算的产品损益与决定",
    detail:
      "你的追问、教学模式与界面语言；该产品销售收入、变动成本总额、可避免的专属固定成本、分摊的共同固定成本、停产后腾出产能的收益与其余产品营业利润；服务端用同一函数重算的边际贡献、专属利润、营业利润、停产影响、决定与停产前后的公司利润。不发公司名称、科目、凭证与往来单位。",
  },
  en: {
    summary:
      "Sent to AI: this page's six keep-or-drop inputs, with the product's profit and the decision recomputed on the server",
    detail:
      "Your question, the teaching flag and language; the product's revenue and variable cost, the avoidable and allocated fixed costs, the freed capacity's income and the other products' operating profit; the contribution margin, segment margin, operating profit, change on dropping, decision and company profit either way, recomputed on the server with the page's own function. No company name, accounts, journals or parties.",
  },
} as const;
