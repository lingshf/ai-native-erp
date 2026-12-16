// FAMA-67 (D1263): the `errorCorrection` scope's disclosure, matching its whitelist field for
// field. The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const errorCorrectionInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送差错是否重要、原已确认的费用、应确认的费用、所得税税率与法定盈余公积提取比例，以及本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；所填 5 项输入原文；服务端重算的结果：费用、所得税费用、净利润、年初盈余公积与年初未分配利润的调整额，以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: whether the error is material, the expense recorded, the expense that should have been recorded, the income tax rate and the statutory surplus reserve rate, and this page's results",
    detail:
      "Your question, the teaching flag and language; the five inputs as typed; recomputed on the server: the changes in expense, income tax expense, net profit, opening surplus reserve and opening undistributed profit, and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
