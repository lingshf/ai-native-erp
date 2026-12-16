// FAMA-66 (D1261): the `subsequentEvents` scope's disclosure, matching its whitelist field for
// field. The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const subsequentEventsInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送是否在资产负债表日已存在该状况、已确认的预计负债、判决赔偿额、所得税税率与法定盈余公积提取比例，以及本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；所填 5 项输入原文；服务端重算的结果：以前年度损益调整、所得税费用、净利润、盈余公积与未分配利润的调整额，以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: whether the condition existed at the reporting date, the provision recognised, the settlement, the income tax rate and the statutory surplus reserve rate, and this page's results",
    detail:
      "Your question, the teaching flag and language; the five inputs as typed; recomputed on the server: the prior-year loss adjustment and the changes in income tax expense, net profit, surplus reserve and retained earnings, and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
