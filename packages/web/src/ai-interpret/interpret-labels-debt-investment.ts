// FAMA-33 (D1055): the `debtInvestment` scope's disclosure, matching its whitelist row field for field.
export const debtInvestmentInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：本页债权投资的五项输入，以及服务端重算的初始入账金额、实际利率、摊销表摘录、合计利息收入与分录",
    detail:
      "你的追问、教学模式与界面语言；面值、每期票面利率、期数、支付价款与交易费用；服务端用同一函数重算的初始入账金额、利息调整、每期票面利息、实际利率、合计利息收入、摊销表行数与第 1、2 行和最后一行、分录预览（无法求出实际利率时只发原因、初始入账金额与未折现现金流合计）。不发公司名称、科目余额、凭证、台账数据、样例编号与完整摊销表。",
  },
  en: {
    summary:
      "Sent to AI: this page's five debt-investment inputs, with the initial amount, effective rate, schedule excerpt, total interest income and journal recomputed on the server",
    detail:
      "Your question, the teaching flag and language; the face value, coupon rate per period, number of periods, price and transaction costs; the initial amount, interest adjustment, coupon per period, effective rate, total interest income, the schedule's row count with rows 1, 2 and the last, and the journal preview, recomputed on the server with the page's own function (when no effective rate exists, only the reason, the initial amount and the undiscounted cash flows). No company name, ledger balances, journals, register data, sample id or full schedule.",
  },
} as const;
