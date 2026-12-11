// FAMA-48 (D1141): the `provisions` scope's disclosure, matching its whitelist field for field.
// The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const provisionsInterpretLabels = {
  zh: {
    summary: "发送给 AI：发送你填的计量口径、可能结果或区间、可能性、折现与补偿数据和本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；你填的输入原文；服务端重算的结果：档位、估计口径、最佳估计数、账面金额、首年利息与补偿资产。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: the measurement basis, outcomes or range, likelihood, discounting and reimbursement data you typed, and this page's results",
    detail:
      "Your question, the teaching flag and language; the inputs as typed; recomputed on the server: the tier, the basis, the best estimate, the carrying amount, the first year's interest and the reimbursement asset. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
