// FAMA-89 (D1337): the `managerialStatementAnalysis` scope's disclosure, matching its whitelist
// field for field. The page's privacy text repeats `summary` and the last sentence of `detail`
// word for word.
export const managerialStatementAnalysisInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送上年与本年的营业收入、税后经营净利润、税后利息费用、净经营资产与净负债，以及本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；所填 10 项输入原文；服务端重算的结果：两年各自的股东权益、净利润与改进的杜邦分析 8 个比率，连环替代的两步中间值、三项影响与权益净利率变动，以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: both years' revenue, after-tax operating profit, after-tax interest, net operating assets and net debt, and this page's results",
    detail:
      "Your question, the teaching flag and language; the ten inputs as typed; recomputed on the server: each year's equity, net profit and eight improved DuPont ratios, the chain substitution's two intermediate steps, three effects and change in ROE, and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
