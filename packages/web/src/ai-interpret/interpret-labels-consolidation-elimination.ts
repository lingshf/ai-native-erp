// FAMA-31 (D1046): the `consolidationElimination` scope's disclosure, matching its whitelist row field for field.
export const consolidationEliminationInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：本页合并工作底稿的九项输入，以及服务端重算的初始计量、成本法到权益法的调整、少数股东权益、未实现利润、合并净利润与抵销分录",
    detail:
      "你的追问、教学模式与界面语言；合并成本、持股比例、购买日子公司所有者权益、子公司净利润与现金股利、母公司自身净利润、内部销售收入与成本、期末仍持有的比例；服务端用同一函数重算的应享份额、商誉、购买日与期末少数股东权益、净利润与股利份额、调整后投资、成本法投资收益、子公司期末权益、少数股东损益、未实现利润、合并净利润与归属拆分、抵销分录预览。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: this page's nine consolidation worksheet inputs, with the initial measurement, cost-to-equity adjustment, non-controlling interest, unrealized profit, consolidated net income and eliminations recomputed on the server",
    detail:
      "Your question, the teaching flag and language; the cost, ownership, the subsidiary's equity at acquisition, its net income and dividends, the parent's own net income, the intra-group sale, its cost and the share still held; the share of net assets, goodwill, non-controlling interest at acquisition and at year end, income and dividend shares, adjusted investment, cost-method income, the subsidiary's ending equity, non-controlling income, unrealized profit, consolidated net income and its split, and the eliminations preview, recomputed on the server with the page's own function. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
