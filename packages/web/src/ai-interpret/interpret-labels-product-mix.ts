// FAMA-24 (D993): the `productMix` scope's disclosure, matching its whitelist row field for field.
export const productMixInterpretLabels = {
  zh: {
    summary: "发送给 AI：本页各产品与约束资源的输入，以及服务端重算的排序、生产计划、利润与对照",
    detail:
      "你的追问、教学模式与界面语言；各产品名称、单价、单位变动成本、单位耗用约束资源与最大需求量，可用产能与固定成本；服务端用同一函数重算的单位边际贡献、单位资源边际贡献、名次、产量、用时、边际贡献、闲置产能、利润、多一小时的近似与实际增量，以及按单位边际贡献排序的对照。不发公司名称、科目、凭证与库存台账。",
  },
  en: {
    summary:
      "Sent to AI: this page's products and constrained resource, with the ranking, production plan, profit and contrast recomputed on the server",
    detail:
      "Your question, the teaching flag and language; each product's name, price, unit variable cost, resource per unit and maximum demand, the capacity and fixed costs; the unit contribution, contribution per hour, rank, quantity, hours, contribution, idle capacity, profit, the extra hour's approximation and actual increase, and the contrast ranked by unit contribution, recomputed on the server with the page's own function. No company name, accounts, journals or stock ledger.",
  },
} as const;
