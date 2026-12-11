// FAMA-47 (D1136): the `cashBudget` scope's disclosure, matching its whitelist field for field.
// The page's privacy text repeats `summary` and the last sentence of `detail` word for word.
export const cashBudgetInterpretLabels = {
  zh: {
    summary: "发送给 AI：发送你填的四个季度销售与支出、收付比例、现金与借款条件和本页计算结果",
    detail:
      "你的追问、教学模式与界面语言；你填的输入原文；服务端重算的结果：每季收现、付现、融资前余额、借款、还款与利息及逐笔还款，全年合计，年末应收、应付、未还本金与应计利息、年末现金。不发公司名称、科目余额、凭证、台账数据与样例编号。",
  },
  en: {
    summary:
      "Sent to AI: the four quarters' sales and spending, settlement rates, cash and borrowing terms, and this page's results",
    detail:
      "Your question, the teaching flag and language; the inputs as typed; recomputed on the server: each quarter's collections, disbursements, balance before financing, borrowing, repayment and interest with each loan repaid, the year's totals, year-end receivables, payables, loans owed with accrued interest, and year-end cash. No company name, ledger balances, journals, register data or sample id.",
  },
} as const;
