// FG26-C (§10): the `bankStatement` scope's disclosure, matching its whitelist field for field;
// loaded with the lazy panel only. Opening the panel sends nothing; sending does.
export const bankStatementInterpretLabels = {
  zh: {
    summary:
      "打开面板不发送；提交时发送给 AI：对账单状态、行数与各类匹配计数、期初/期末余额、存入与支出合计，以及账面余额、未达账项、待入账行与差额",
    detail:
      "你的追问、教学模式与界面语言。银行账户名称与科目、对账单号、行的参考号/摘要/银行流水号、凭证与往来方不发送。",
  },
  en: {
    summary:
      "Opening the panel sends nothing; Send shares with AI: the statement's status, its line and match counts, opening and closing balances, deposit and withdrawal totals, and the ledger balance, outstanding items, lines not yet booked and the difference",
    detail:
      "Your question, the teaching flag and language. The bank account's name and ledger account, the statement number, line references, descriptions and bank references, vouchers and counterparties are not sent.",
  },
} as const;
