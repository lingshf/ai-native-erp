// AI-31 (D1167 ③): the `tradeConfig` scope's disclosure, matching its whitelist field for field;
// loaded with the lazy panel only. Opening the panel sends nothing; sending does.
export const tradeConfigInterpretLabels = {
  zh: {
    summary:
      "打开面板不发送；提交时发送给 AI：这一行的编码、名称、日期区间与规则内容；引用的编码（不含其名称），列表各至多 20 项",
    detail:
      "你的追问、教学模式与界面语言。版次、公司名称、被引用对象的名称或状态、余额与单据不发送。",
  },
  en: {
    summary:
      "Opening the panel sends nothing; Send shares with AI: this row's code, name, date range and rule; the codes it references (not their names), up to 20 per list",
    detail:
      "Your question, the teaching flag and language. The revision, company name, referenced names or status, balances and documents are not sent.",
  },
} as const;
