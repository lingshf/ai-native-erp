// FAMA-34 (D1059): the `fvociDebt` scope's disclosure, matching its whitelist row field for field.
export const fvociDebtInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：本页其他债权投资的八项输入，以及服务端重算的实际利率、摊销与公允价值表摘录、处置与分录",
    detail:
      "你的追问、教学模式与界面语言；面值、每期票面利率、期数、支付价款、交易费用、处置期、各期末公允价值与出售价款；服务端用同一函数重算的初始入账金额、利息调整、每期票面利息、实际利率、第 1 至处置期合计利息收入、表行数与第 1、2 行和处置期一行（含公允价值、本期变动与累计其他综合收益）、处置结果、分录预览（无法求出实际利率时只发原因、初始入账金额与未折现现金流合计）。不发公司名称、科目余额、凭证、台账数据、样例编号与完整表。",
  },
  en: {
    summary:
      "Sent to AI: this page's eight FVOCI debt inputs, with the effective rate, schedule excerpt, disposal and journal recomputed on the server",
    detail:
      "Your question, the teaching flag and language; the face value, coupon rate per period, number of periods, price, transaction costs, disposal period, closing fair values and sale price; the initial amount, interest adjustment, coupon per period, effective rate, interest income to disposal, the schedule's row count with rows 1, 2 and the disposal row (with fair value, change and accumulated OCI), the disposal and the journal preview, recomputed on the server with the page's own function (when no effective rate exists, only the reason, the initial amount and the undiscounted cash flows). No company name, ledger balances, journals, register data, sample id or full schedule.",
  },
} as const;
