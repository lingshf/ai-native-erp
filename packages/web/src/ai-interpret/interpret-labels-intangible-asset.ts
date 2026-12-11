// FAMA-43 (D1129): the `intangibleAsset` scope's disclosure, matching its whitelist field for
// field. The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const intangibleAssetInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送你填的研究阶段与开发阶段支出、使用寿命、达到预定用途的月份、勾选时的减值测试和本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；你填的输入原文（研究阶段支出、开发阶段不满足与满足资本化条件的支出、使用寿命、达到预定用途的月份，勾选减值测试时的年份与可收回金额，未勾选时为空）；服务端用同一函数重算的结果：计入当期损益的支出与合计、形成的无形资产、逐年月数、摊销、减值与年末账面价值、减值测试的账面价值与减值损失、第 1 年计入损益合计。不发项目名称、公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: the research and development spending, useful life and month it is ready that you typed, the impairment test when ticked, and this page's results",
    detail:
      "Your question, the teaching flag and language; the inputs exactly as typed (research spending, development spending that does and does not qualify, useful life, the month it is ready, and the test's year and recoverable amount when ticked, otherwise empty); recomputed on the server with the page's own function: the spending expensed and its total, the asset formed, each year's months, amortisation, impairment and closing carrying amount, the test's carrying amount and loss, and year 1's expense. No project name, company name, ledger balances, journals, register data or sample id.",
  },
} as const;
