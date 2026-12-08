// FAMA-29 (D1031): the `jobCosting` scope's disclosure, matching its whitelist row field for field.
export const jobCostingInterpretLabels = {
  zh: {
    summary: "发送给 AI：本页分批法的输入与各订单金额，以及服务端重算的分配率、订单成本与差额",
    detail:
      "你的追问、教学模式与界面语言；预计全年制造费用、预计全年直接人工工时、本期实际制造费用，以及每张订单的状态、数量、直接材料、直接人工与工时；服务端用同一函数重算的预定分配率、各订单已分配制造费用、订单成本与单位成本、四项合计、在产品、产成品、销售成本、多分配或少分配差额与调整后销售成本。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: this page's job costing inputs and job amounts, with the rate, job costs and overhead difference recomputed on the server",
    detail:
      "Your question, the teaching flag and language; the budgeted overhead, budgeted labour hours, actual overhead, and each job's status, units, direct materials, direct labour and hours; the predetermined rate, each job's applied overhead, total and unit cost, the four totals, work in process, finished goods, cost of goods sold, the under- or over-applied difference and the adjusted cost of goods sold, recomputed on the server with the page's own function. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
