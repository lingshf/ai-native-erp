// FAMA-96 (D1361): the `contractCosts` scope's disclosure, matching its whitelist field for
// field. The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const contractCostsInterpretLabels = {
  zh: {
    summary:
      "发送给 AI：发送所填的取得与履约支出、摊销期、已摊销月数、剩余对价与估计成本，以及本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；所填 8 项输入原文；服务端重算的结果：两项成本发生的支出、计入当期损益与确认为资产的部分，每月摊销、累计摊销与减值前账面价值，减值测试的合计、剩余对价、估计将要发生的成本、差额、减值损失与减值后账面价值，以及本页可说的结论。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: the costs to obtain and fulfil, amortisation months, months amortised, consideration left and costs to come, and this page's results",
    detail:
      "Your question, the teaching flag and language; the eight inputs as typed; recomputed on the server: for both costs the amounts incurred, expensed and recognised as an asset, amortised per month and to date and the carrying amount before impairment; the impairment test's total, consideration left, costs to come, difference, impairment loss and carrying amount after it; and the conclusions this page may state. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
