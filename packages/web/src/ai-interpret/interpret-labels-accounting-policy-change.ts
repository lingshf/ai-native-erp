// FAMA-69 (D1271): the `accountingPolicyChange` scope's disclosure, matching its whitelist field
// for field. The page's privacy text repeats `summary` and the last sentence of `detail` word for
// word.
export const accountingPolicyChangeInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送累积影响数能否切实可行地确定、三段税前利润差异、所得税税率与法定盈余公积提取比例，以及本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；所填 6 项输入原文；服务端重算的结果：各段所得税影响、上年年初留存收益与上年净利润的调整额、累积影响数、年初盈余公积与年初未分配利润的调整额、本年所得税费用与本年净利润的影响，以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: whether the cumulative effect is practicably determinable, the three profit before tax differences, the income tax rate and the statutory surplus reserve rate, and this page's results",
    detail:
      "Your question, the teaching flag and language; the six inputs as typed; recomputed on the server: each tax effect, the prior-year opening retained earnings and net profit adjustments, the cumulative effect, the opening surplus reserve and undistributed profit adjustments, the effects on this year's tax expense and net profit, and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
