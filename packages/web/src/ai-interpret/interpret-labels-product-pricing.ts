// FAMA-76 (D1310): the `productPricing` scope's disclosure, matching its whitelist field for
// field. The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const productPricingInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送单位直接材料、直接人工、变动制造费用、固定制造费用总额、产量、两种成本加成率、目标价格与目标利润率，以及本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；所填 9 项输入原文；服务端重算的结果：单位变动成本，单位固定制造费用，单位制造成本，完全成本加成价格，变动成本加成价格，单位目标利润，目标成本，成本差距，以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: the unit direct materials, direct labour and variable overhead, the total fixed overhead, the units produced, the two markups, the target price and target margin, and this page's results",
    detail:
      "Your question, the teaching flag and language; the nine inputs as typed; recomputed on the server: the unit variable cost, unit fixed overhead and unit manufacturing cost, the full-cost-plus and variable-cost-plus prices, the unit target profit, the target cost, the cost gap, and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
