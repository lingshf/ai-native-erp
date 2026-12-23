// FAMA-86 (D1331): the `equityMethodTransition` scope's disclosure, matching its whitelist field
// for field. The page's privacy text repeats `summary` and the last sentence of `detail` word for
// word.
export const equityMethodTransitionInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送原投资成本与持股比例、取得日可辨认净资产公允价值、处置比例与价款、被投资单位的净利润、股利与其他综合收益变动、盈余公积提取比例，以及本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；所填 10 项输入原文；服务端重算的结果：剩余持股比例，处置部分的账面价值与处置损益，剩余投资成本、享有的净资产公允价值份额、二者差额与调整投资成本，三项份额与追溯调整后的账面价值，调整留存收益、盈余公积与未分配利润，本年投资收益，以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: the original cost and ownership, the fair net assets on acquisition, the share sold and its proceeds, the investee's profit, dividends and OCI change, the surplus reserve rate, and this page's results",
    detail:
      "Your question, the teaching flag and language; the ten inputs as typed; recomputed on the server: the retained percentage, the carrying amount sold and the disposal gain, the remaining cost, its share of fair net assets, their difference and the cost adjustment, the three shares and the adjusted carrying amount, the retained earnings adjustment with its surplus reserve and undistributed profit, this year's investment income, and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
