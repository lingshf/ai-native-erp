// FAMA-27 (D1017): the `transferPricing` scope's disclosure, matching its whitelist row field for
// field.
export const transferPricingInterpretLabels = {
  zh: {
    summary: "发送给 AI：本页转移定价的七项输入，以及服务端重算的价格区间与三种转移价的结果",
    detail:
      "你的追问、教学模式与界面语言；转移数量、剩余产能、市价、单位变动成本、单位固定成本、加成率与买方外购价；服务端用同一函数重算的让出外销数量、单位机会成本、最低价、最高价、公司整体利润变化，以及市价、成本加成价、协商价下的转移价、卖方与买方利润变化、双方是否接受、是否转移与是否目标不一致。不发公司名称、科目代码、凭证与账簿余额。",
  },
  en: {
    summary:
      "Sent to AI: this page's seven transfer-pricing inputs, with the price range and the three prices' results recomputed on the server",
    detail:
      "Your question, the teaching flag and language; the units transferred, idle capacity, market price, variable and fixed cost per unit, markup and the buyer's outside price; the outside sales given up, opportunity cost per unit, lowest and highest price and the company's profit change, and for the market, cost-plus and negotiated prices the price, each division's profit change, who accepts, whether it transfers and whether there is goal incongruence, recomputed on the server with the page's own function. No company name, account codes, journals or ledger balances.",
  },
} as const;
