// FAMA-80 (D1316): the `sustainableGrowth` scope's disclosure, matching its whitelist field for
// field. The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const sustainableGrowthInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送销售净利率、期末总资产周转次数、期末权益乘数、利润留存率与计划增长率，以及本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；所填 5 项输入原文；服务端重算的结果：权益净利率、可持续增长率与所需利润留存率，以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: the net profit margin, asset turnover, equity multiplier, retention ratio and planned growth, and this page's results",
    detail:
      "Your question, the teaching flag and language; the five inputs as typed; recomputed on the server: the return on equity, the sustainable growth rate and the required retention ratio, and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
