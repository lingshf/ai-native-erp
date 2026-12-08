// FAMA-36 (D1070): the `expectedCreditLoss` scope's disclosure, matching its whitelist row field for field.
export const expectedCreditLossInterpretLabels = {
  zh: {
    summary: "发送给 AI：本页债权投资的五项输入与各期评估，以及服务端重算的减值表摘录与三项合计",
    detail:
      "你的追问、教学模式与界面语言；面值、票面利率、期数、价款、交易费用与各期末阶段和预期信用损失；服务端用同一函数重算的评估行数与第 1、2 行和最后一行（含阶段、计息基础及其金额、利息收入、计入损失准备的差额、预期信用损失与本期计提 / 转回），以及利息收入合计、信用减值损失合计与期末损失准备。不发公司名称、科目余额、凭证、台账数据、样例编号、完整表、分录、实际利率与账面余额。",
  },
  en: {
    summary:
      "Sent to AI: this page's five debt-investment inputs and assessments, with the impairment table excerpt and three totals recomputed on the server",
    detail:
      "Your question, the teaching flag and language; the face value, coupon rate, periods, price, transaction costs and each period's stage and expected credit losses; the assessment count with rows 1, 2 and the last (stage, interest basis and its amount, interest income, the amount added to the allowance, expected losses and the charge or reversal), total interest income, total impairment losses and the closing loss allowance, recomputed on the server with the page's own function. No company name, ledger balances, journals, register data, sample id, full table, journal entries, effective rate or carrying amounts.",
  },
} as const;
