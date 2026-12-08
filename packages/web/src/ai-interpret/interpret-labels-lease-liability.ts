// FAMA-32 (D1047): the `leaseLiability` scope's disclosure, matching its whitelist row field for field.
export const leaseLiabilityInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：本页租赁的五项输入，以及服务端重算的租赁负债、使用权资产、摊销表摘录、合计利息与分录",
    detail:
      "你的追问、教学模式与界面语言；每期付款额、期数、每期利率、付款时点与初始直接费用；服务端用同一函数重算的开始日已付款、租赁负债、使用权资产、合计利息、摊销表行数与第 1、2 行和最后一行、分录预览。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: this page's five lease inputs, with the lease liability, right-of-use asset, schedule excerpt, total interest and journal recomputed on the server",
    detail:
      "Your question, the teaching flag and language; the payment per period, number of periods, rate per period, payment timing and initial direct costs; the payments made at commencement, lease liability, right-of-use asset, total interest, the schedule's row count with rows 1, 2 and the last, and the journal preview, recomputed on the server with the page's own function. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
