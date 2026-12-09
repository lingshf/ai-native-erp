// AI-25 (D1088 ③⑥): the `ledgerAccount` scope's disclosure, matching its whitelist field for
// field; loaded with the lazy panel only. Opening the panel sends nothing; sending does.
export const ledgerAccountInterpretLabels = {
  zh: {
    summary:
      "打开面板不发送；提交解读时发送给 AI：这个科目的代码、名称与类别，月份、阶段与币种，期初余额、借方合计、贷方合计、期末余额与行数，是否按维度筛选，以及前 3 行的日期、借方、贷方与余额；数字按屏幕上这份明细账的快照在服务端重新读取",
    detail:
      "你的追问、教学模式与界面语言。来源单据、摘要、分录号、行号、维度与维度值、公司名称不发送；3 行之后的明细也不发送。若这期间科目被修改，解读会失败，请先点“刷新为最新账簿”再解读。",
  },
  en: {
    summary:
      "Opening the panel sends nothing; asking for the interpretation sends AI: this account's code, name and category; the month, stage and currency; the opening balance, debit and credit totals, closing balance and row count; whether a dimension filter is on; and the first 3 rows' date, debit, credit and balance, read again on the server at the snapshot on screen",
    detail:
      "Your question, the teaching flag and language. Source documents, memos, journal and line numbers, dimensions and their values and the company name are not sent, nor any row after the third. If the account changed meanwhile, the request fails: press “Refresh to latest ledger” first.",
  },
} as const;
