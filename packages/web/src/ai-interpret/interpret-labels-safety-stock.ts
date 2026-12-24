// FAMA-93 (D1348): the `safetyStock` scope's disclosure, matching its whitelist field for field.
// The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const safetyStockInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送年订货次数、单位缺货成本、单位年储存变动成本与交货期需求分布，以及本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；所填 13 项输入原文；服务端重算的结果：交货期平均需求，各方案的保险储备、再订货点、每次期望缺货量、年缺货成本、保险储备年储存成本与总成本，总成本最低的方案，以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: orders per year, the stockout and carrying costs per unit and the lead-time demand distribution, and this page's results",
    detail:
      "Your question, the teaching flag and language; the thirteen inputs as typed; recomputed on the server: mean lead-time demand and, for each option, safety stock, reorder point, expected shortage per order, annual stockout cost, safety stock carrying cost and total cost, the lowest-cost option, and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
