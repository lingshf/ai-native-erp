// FAMA-84 (D1326): the `definedBenefitPlan` scope's disclosure, matching its whitelist field for
// field. The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const definedBenefitPlanInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送期初与期末的设定受益义务和计划资产、折现率、当期服务成本、缴存额与支付的福利，以及本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；所填 8 项输入原文；服务端重算的结果：利息费用、利息收入与净利息，计入当期损益的金额，预计期末义务与精算损失，预计期末计划资产与回报扣除利息收入，计入其他综合收益的金额，期初与期末净负债，以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: the opening and closing obligation and plan assets, the discount rate, service cost, contributions and benefits paid, and this page's results",
    detail:
      "Your question, the teaching flag and language; the eight inputs as typed; recomputed on the server: interest cost, interest income and net interest, the profit or loss amount, the expected closing obligation and actuarial loss, the expected closing plan assets and return excluding interest income, other comprehensive income, the opening and closing net liability, and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
